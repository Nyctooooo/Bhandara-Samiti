create function public.record_auth_event(event_name text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or event_name not in ('SIGNED_IN','ADMIN_MFA_VERIFIED') or (event_name='ADMIN_MFA_VERIFIED' and not private.is_admin()) then raise insufficient_privilege; end if;
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id) values(auth.uid(),case when private.is_admin() then 'admin' else 'member' end,event_name,'auth',auth.uid());
end $$;
revoke all on function public.record_auth_event(text) from public,anon;
grant execute on function public.record_auth_event(text) to authenticated;
