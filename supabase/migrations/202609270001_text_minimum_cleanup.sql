-- Forward-only cleanup. Required text stays trimmed, nonblank, and bounded.
-- Structural checks, RLS, roles, schedules, and RPC grants are unchanged.

alter table public.contributors
  drop constraint contributors_organization_check,
  drop constraint contributors_motivation_check,
  drop constraint contributors_text_nonblank,
  add constraint contributors_text_nonblank check (
    organization = btrim(organization) and length(organization) between 1 and 160 and
    motivation = btrim(motivation) and length(motivation) between 1 and 2000
  );

alter table public.bhandaras
  drop constraint bhandaras_title_check,
  drop constraint bhandaras_description_check,
  drop constraint bhandaras_organizer_check,
  drop constraint bhandaras_venue_check,
  drop constraint bhandaras_address_check,
  drop constraint bhandaras_locality_check,
  drop constraint bhandaras_city_check,
  drop constraint bhandaras_state_check,
  drop constraint bhandaras_food_check,
  drop constraint bhandaras_access_info_check,
  drop constraint bhandaras_text_nonblank,
  add constraint bhandaras_text_nonblank check (
    title = btrim(title) and length(title) between 1 and 120 and
    description = btrim(description) and length(description) between 1 and 4000 and
    organizer = btrim(organizer) and length(organizer) between 1 and 160 and
    venue = btrim(venue) and length(venue) between 1 and 160 and
    address = btrim(address) and length(address) between 1 and 300 and
    locality = btrim(locality) and length(locality) between 1 and 100 and
    city = btrim(city) and length(city) between 1 and 100 and
    state = btrim(state) and length(state) between 1 and 100 and
    food = btrim(food) and length(food) between 1 and 500 and
    access_info = btrim(access_info) and length(access_info) between 1 and 1000
  );

alter table public.reports
  drop constraint reports_reporter_name_check,
  drop constraint reports_details_check,
  add constraint reports_text_nonblank check (
    reporter_name = btrim(reporter_name) and length(reporter_name) between 1 and 100 and
    details = btrim(details) and length(details) between 1 and 2000
  );

alter table public.contact_messages
  drop constraint contact_messages_name_check,
  drop constraint contact_messages_subject_check,
  drop constraint contact_messages_message_check,
  add constraint contact_messages_text_nonblank check (
    name = btrim(name) and length(name) between 1 and 100 and
    subject = btrim(subject) and length(subject) between 1 and 150 and
    message = btrim(message) and length(message) between 1 and 4000
  );

alter table public.moderator_applications
  drop constraint moderator_applications_full_name_check,
  drop constraint moderator_applications_city_area_check,
  drop constraint moderator_applications_about_check,
  drop constraint moderator_applications_motivation_check,
  drop constraint moderator_applications_management_help_check,
  drop constraint moderator_applications_languages_check,
  add constraint moderator_applications_text_nonblank check (
    full_name = btrim(full_name) and length(full_name) between 1 and 120 and
    city_area = btrim(city_area) and length(city_area) between 1 and 160 and
    about = btrim(about) and length(about) between 1 and 2000 and
    motivation = btrim(motivation) and length(motivation) between 1 and 2000 and
    management_help = btrim(management_help) and length(management_help) between 1 and 2000 and
    languages = btrim(languages) and length(languages) between 1 and 300
  );

-- Owner notes stay on the owner-only table; staff receives a narrow history RPC.
drop policy staff_history on public.moderation_actions;
create function public.moderation_history(listing_id uuid)
returns table(id uuid, decision text, feedback text, created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.can_moderate() then raise insufficient_privilege; end if;
  return query select a.id,a.decision,a.feedback,a.created_at
    from public.moderation_actions a where a.bhandara_id=listing_id
    order by a.created_at desc limit 10;
end $$;

create or replace function public.set_contributor_trust(target uuid, trust_state text, reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.can_moderate() or exists(select 1 from private.admins where user_id=target) then raise insufficient_privilege; end if;
 if trust_state not in ('NEW','TRUSTED','NEEDS_REVIEW','SUSPENDED') or coalesce(length(btrim(reason)),0) not between 1 and 2000 then raise exception 'State and reason required'; end if;
 update public.contributors set trust=trust_state,trust_reason=btrim(reason) where id=target;
 if not found then raise exception 'Contributor missing'; end if;
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),(select role from private.admins where user_id=auth.uid()),'TRUST_REVIEW','contributors',target,jsonb_build_object('trust',trust_state,'reason',btrim(reason)));
end $$;

create or replace function public.review_verification(listing_id uuid, result text, reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.can_moderate() then raise insufficient_privilege; end if;
 if result not in ('not_checked','strong','partial','weak','conflicting') or coalesce(length(btrim(reason)),0) not between 1 and 2000 then raise exception 'Review and reason required'; end if;
 update public.bhandaras set corroboration=result,verification_note=reason where id=listing_id and recurring;
 if not found then raise exception 'Recurring listing required'; end if;
 insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values(listing_id,auth.uid(),'verification','',result||': '||reason);
end $$;

-- Preserve decision, authorization, concurrency, notification, and audit behavior.
-- Only replace the arbitrary minimum for already-required explanations.
create or replace function public.moderate_bhandara(listing_id uuid, expected_version integer, decision text, feedback text, private_note text) returns void language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras;
 begin
 if not private.can_moderate() then raise insufficient_privilege; end if;
 if decision not in ('approved','rejected','changes_requested','archived','cancelled') or length(feedback)>2000 or length(private_note)>2000 then raise exception 'Invalid decision'; end if;
 if decision in ('rejected','changes_requested') and coalesce(length(trim(feedback)),0)<1 then raise exception 'Explain the decision'; end if;
 select * into b from public.bhandaras where id=listing_id for update;
 if not found or b.version is distinct from expected_version or (decision in ('approved','rejected','changes_requested') and b.status<>'pending') or (decision in ('archived','cancelled') and b.status<>'approved') then raise exception 'Listing changed. Refresh the queue.' using errcode='40001'; end if;
 if decision='approved' and (not exists(select 1 from public.contributors where id=b.contributor_id and status='verified') or (not b.recurring and b.ends_at<now())) then raise exception 'Contributor not verified or event expired'; end if;
 if decision='approved' and b.replaces_id is not null then update public.bhandaras set status='archived',version=version+1,updated_at=now() where id=b.replaces_id and status='approved'; end if;
 update public.bhandaras set status=decision,feedback=moderate_bhandara.feedback,version=version+1,approved_by=case when decision='approved' then auth.uid() else approved_by end,approved_at=case when decision='approved' then now() else approved_at end,updated_at=now() where id=listing_id;
 insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values(listing_id,auth.uid(),decision,feedback,private_note);
 insert into public.notifications(user_id,bhandara_id,title) values(b.contributor_id,b.id,'Your listing: '||replace(decision,'_',' '));
 if decision='approved' then perform private.notify_listing(b); end if;
 end $$;
revoke all on function public.moderation_history(uuid) from public,anon;
grant execute on function public.moderation_history(uuid) to authenticated;

-- Keep role checks and audit behavior; only the explanation length changes.
create or replace function public.manage_moderator(target uuid, enabled boolean, reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() or target=auth.uid() then raise insufficient_privilege; end if;
 if coalesce(length(btrim(reason)),0) not between 1 and 2000 then raise exception 'Explain the membership change'; end if;
 perform pg_advisory_xact_lock(hashtext('moderator-management'));
 if exists(select 1 from private.admins where user_id=target and role='owner') then raise insufficient_privilege; end if;
 insert into private.admins(user_id,active,role) values(target,enabled,'moderator')
 on conflict(user_id) do update set active=excluded.active where private.admins.role='moderator';
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),'owner',case when enabled then 'MODERATOR_ENABLED' else 'MODERATOR_SUSPENDED' end,'admin',target,jsonb_build_object('reason',btrim(reason)));
end $$;

create or replace function public.set_contributor_status(contributor_id uuid, new_status text, feedback text) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.can_moderate() or exists(select 1 from private.admins where user_id=contributor_id) then raise insufficient_privilege; end if;
 if new_status not in ('verified','suspended','revoked') or coalesce(length(trim(feedback)),0)<1 or length(feedback)>2000 then raise exception 'Status and explanation required'; end if;
 update public.contributors set status=new_status,feedback=set_contributor_status.feedback,verified_by=auth.uid(),verified_at=case when new_status='verified' then now() else verified_at end,updated_at=now() where id=contributor_id;
 if not found then raise exception 'Contributor not found'; end if;
 if new_status in ('suspended','revoked') then update public.bhandaras set status='archived',version=version+1,updated_at=now() where public.bhandaras.contributor_id=set_contributor_status.contributor_id and status='approved'; end if;
 insert into public.notifications(user_id,title) values(contributor_id,'Contributor status: '||new_status); end $$;
