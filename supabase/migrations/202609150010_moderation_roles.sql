-- Preserve the sole existing administrator. Refuse ambiguous ownership.
do $$ begin
 if (select count(*) from private.admins where active) <> 1 then
   raise exception 'Owner mapping required: expected exactly one active legacy administrator';
 end if;
end $$;
alter table private.admins add column role text not null default 'moderator'
 check(role in ('owner','moderator'));
update private.admins set role='owner' where active;
create unique index one_active_owner on private.admins((role)) where role='owner' and active;

create function private.can_moderate() returns boolean language sql stable security definer set search_path='' as $$
 select private.admin_password_session()
 and coalesce(auth.jwt()->>'aal'='aal2',false)
 and coalesce(auth.jwt()->'amr' @> '[{"method":"totp"}]'::jsonb,false)
$$;
revoke all on function private.can_moderate() from public,anon;
grant execute on function private.can_moderate() to authenticated;
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select private.can_moderate() and exists(select 1 from private.admins where user_id=auth.uid() and active and role='owner')
$$;
create or replace function public.my_access() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('admin',private.is_admin(),'moderator',private.can_moderate(),
 'adminEligible',exists(select 1 from private.admins where user_id=auth.uid() and active),
 'role',(select role from private.admins where user_id=auth.uid() and active),
 'adminPassword',private.admin_password_session(),'contributor',private.is_contributor(),
 'sessionActive',exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
 and s.created_at>now()-interval '12 hours' and (s.not_after is null or s.not_after>now())))
$$;
create or replace function public.record_auth_event(event_name text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or event_name not in ('SIGNED_IN','ADMIN_PASSWORD_VERIFIED','ADMIN_MFA_VERIFIED')
 or (event_name='ADMIN_PASSWORD_VERIFIED' and not private.admin_password_session())
 or (event_name='ADMIN_MFA_VERIFIED' and not private.can_moderate()) then raise insufficient_privilege; end if;
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id)
 values(auth.uid(),coalesce((select role from private.admins where user_id=auth.uid() and active),'member'),event_name,'auth',auth.uid());
end $$;

create policy staff_contributors on public.contributors for select to authenticated using(private.can_moderate());
create policy staff_listings on public.bhandaras for select to authenticated using(private.can_moderate());
create policy staff_reports on public.reports for select to authenticated using(private.can_moderate());
create policy staff_history on public.moderation_actions for select to authenticated using(private.can_moderate());
-- Audit, settings, messages, and privileged membership remain owner-only.
create function public.manage_moderator(target uuid, enabled boolean, reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() or target=auth.uid() then raise insufficient_privilege; end if;
 if length(btrim(reason)) not between 10 and 2000 then raise exception 'Explain the membership change'; end if;
 perform pg_advisory_xact_lock(hashtext('moderator-management'));
 if exists(select 1 from private.admins where user_id=target and role='owner') then raise insufficient_privilege; end if;
 insert into private.admins(user_id,active,role) values(target,enabled,'moderator')
 on conflict(user_id) do update set active=excluded.active where private.admins.role='moderator';
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),'owner',case when enabled then 'MODERATOR_ENABLED' else 'MODERATOR_SUSPENDED' end,'admin',target,jsonb_build_object('reason',btrim(reason)));
end $$;
create function public.list_moderators() returns table(user_id uuid,active boolean,role text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 return query select a.user_id,a.active,a.role from private.admins a order by a.role,a.user_id;
end $$;
revoke all on function public.manage_moderator(uuid,boolean,text),public.list_moderators() from public,anon;
grant execute on function public.manage_moderator(uuid,boolean,text),public.list_moderators() to authenticated;

create or replace function public.moderate_bhandara(listing_id uuid, expected_version integer, decision text, feedback text, private_note text) returns void language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras;
 begin
 if not private.can_moderate() then raise insufficient_privilege; end if;
 if decision not in ('approved','rejected','changes_requested','archived','cancelled') or length(feedback)>2000 or length(private_note)>2000 then raise exception 'Invalid decision'; end if;
 if decision in ('rejected','changes_requested') and length(trim(feedback))<10 then raise exception 'Explain the decision'; end if;
 select * into b from public.bhandaras where id=listing_id for update;
 if not found or b.version is distinct from expected_version or (decision in ('approved','rejected','changes_requested') and b.status<>'pending') or (decision in ('archived','cancelled') and b.status<>'approved') then raise exception 'Listing changed. Refresh the queue.' using errcode='40001'; end if;
 if decision='approved' and (not exists(select 1 from public.contributors where id=b.contributor_id and status='verified') or (not b.recurring and b.ends_at<now())) then raise exception 'Contributor not verified or event expired'; end if;
 if decision='approved' and b.replaces_id is not null then update public.bhandaras set status='archived',version=version+1,updated_at=now() where id=b.replaces_id and status='approved'; end if;
 update public.bhandaras set status=decision,feedback=moderate_bhandara.feedback,version=version+1,approved_by=case when decision='approved' then auth.uid() else approved_by end,approved_at=case when decision='approved' then now() else approved_at end,updated_at=now() where id=listing_id;
 insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values(listing_id,auth.uid(),decision,feedback,private_note);
 insert into public.notifications(user_id,bhandara_id,title) values(b.contributor_id,b.id,'Your listing: '||replace(decision,'_',' '));
 if decision='approved' then perform private.notify_listing(b); end if;
 end $$;
create or replace function public.set_contributor_status(contributor_id uuid, new_status text, feedback text) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.can_moderate() or exists(select 1 from private.admins where user_id=contributor_id) then raise insufficient_privilege; end if;
 if new_status not in ('verified','suspended','revoked') or length(trim(feedback))<10 or length(feedback)>2000 then raise exception 'Status and explanation required'; end if;
 update public.contributors set status=new_status,feedback=set_contributor_status.feedback,verified_by=auth.uid(),verified_at=case when new_status='verified' then now() else verified_at end,updated_at=now() where id=contributor_id;
 if not found then raise exception 'Contributor not found'; end if;
 if new_status in ('suspended','revoked') then update public.bhandaras set status='archived',version=version+1,updated_at=now() where public.bhandaras.contributor_id=set_contributor_status.contributor_id and status='approved'; end if;
 insert into public.notifications(user_id,title) values(contributor_id,'Contributor status: '||new_status); end $$;
create or replace function public.manage_inbox(kind text, item_id uuid, new_status text) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.can_moderate() or (kind<>'reports' and not private.is_admin()) then raise insufficient_privilege; end if;
 if kind='reports' and new_status in ('open','reviewing','resolved','dismissed') then update public.reports set status=new_status,resolved_at=case when new_status in ('resolved','dismissed') then now() end,resolved_by=auth.uid() where id=item_id;
 elsif kind='messages' and new_status in ('open','read','resolved','archived') then update public.contact_messages set status=new_status,resolved_at=case when new_status in ('resolved','archived') then now() end where id=item_id;
 else raise exception 'Invalid status'; end if;
 if not found then raise exception 'Item not found'; end if; end $$;

create or replace function private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),case when private.can_moderate() then (select role from private.admins where user_id=auth.uid()) when auth.uid() is null then 'system' else 'member' end,
 TG_OP,TG_TABLE_NAME,case when TG_TABLE_NAME='site_settings' then null else (to_jsonb(new)->>'id')::uuid end,
 jsonb_strip_nulls(jsonb_build_object('status',to_jsonb(new)->>'status','previous_status',case when TG_OP='UPDATE' then to_jsonb(old)->>'status' end)));
 return new;
 end $$;
create policy staff_images on public.bhandara_images for select to authenticated using(private.can_moderate());
