-- Additive admin auth separation. No user/admin records are deleted or deactivated.
-- AMR is signed by Supabase Auth, never accepted from user_metadata or request bodies.
create function private.admin_password_session() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->'amr' @> '[{"method":"password"}]'::jsonb,false)
 and exists(select 1 from private.admins where user_id=auth.uid() and active)
 and exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
   and s.created_at>now()-interval '12 hours' and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function private.admin_password_session() from public,anon,authenticated;

create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select private.admin_password_session()
 and coalesce(auth.jwt()->>'aal'='aal2',false)
 and coalesce(auth.jwt()->'amr' @> '[{"method":"totp"}]'::jsonb,false)
$$;

create or replace function public.my_access() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('admin',private.is_admin(),'adminEligible',exists(select 1 from private.admins where user_id=auth.uid() and active),
 'adminPassword',private.admin_password_session(),'contributor',private.is_contributor(),
 'sessionActive',exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
   and s.created_at>now()-interval '12 hours' and (s.not_after is null or s.not_after>now())))
$$;

create or replace function public.record_auth_event(event_name text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or event_name not in ('SIGNED_IN','ADMIN_PASSWORD_VERIFIED','ADMIN_MFA_VERIFIED')
 or (event_name='ADMIN_PASSWORD_VERIFIED' and not private.admin_password_session())
 or (event_name='ADMIN_MFA_VERIFIED' and not private.is_admin()) then raise insufficient_privilege; end if;
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id)
 values(auth.uid(),case when private.admin_password_session() then 'admin' else 'member' end,event_name,'auth',auth.uid());
end $$;

-- Private operational summary. Exposes aggregate counts only, not push endpoints or keys.
create function public.admin_delivery_summary() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 return (select jsonb_build_object(
 'queued',count(*) filter(where delivered_at is null and attempts<5),
 'delivered',count(*) filter(where delivered_at is not null),
 'exhausted',count(*) filter(where delivered_at is null and attempts>=5)) from private.push_jobs);
end $$;
revoke all on function public.admin_delivery_summary() from public,anon;
grant execute on function public.admin_delivery_summary() to authenticated;
