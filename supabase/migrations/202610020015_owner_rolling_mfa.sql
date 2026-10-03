alter table private.admins
  add column owner_workspace_activity_at timestamptz;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path='' as $$
  select private.can_moderate()
    and exists (
      select 1 from private.admins a
      where a.user_id=auth.uid() and a.active and a.role='owner'
        and a.owner_workspace_activity_at >= now()-interval '7 days'
    )
$$;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'admin',private.is_admin(),
    'moderator',private.can_moderate(),
    'adminEligible',exists(select 1 from private.admins where user_id=auth.uid() and active),
    'role',(select role from private.admins where user_id=auth.uid() and active),
    'adminPassword',private.admin_password_session(),
    'contributor',private.is_contributor(),
    'sessionActive',exists(
      select 1 from auth.sessions s
      where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
        and s.created_at>now()-interval '12 hours'
        and (s.not_after is null or s.not_after>now())
    )
  )
$$;

create or replace function public.record_auth_event(event_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null
    or event_name not in ('SIGNED_IN','ADMIN_PASSWORD_VERIFIED','ADMIN_MFA_VERIFIED')
    or (event_name='ADMIN_PASSWORD_VERIFIED' and not private.admin_password_session())
    or (event_name='ADMIN_MFA_VERIFIED' and not private.can_moderate()) then
    raise insufficient_privilege;
  end if;

  if event_name='ADMIN_MFA_VERIFIED' then
    update private.admins
      set owner_workspace_activity_at=now()
      where user_id=auth.uid() and active and role='owner';
  end if;

  insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id)
  values(
    auth.uid(),
    coalesce((select role from private.admins where user_id=auth.uid() and active),'member'),
    event_name,'auth',auth.uid()
  );
end
$$;

create function public.touch_owner_workspace_activity() returns boolean
language plpgsql security definer set search_path='' as $$
declare last_activity timestamptz;
begin
  if not private.can_moderate() then return false; end if;

  select owner_workspace_activity_at into last_activity
    from private.admins
    where user_id=auth.uid() and active and role='owner';
  if not found or last_activity is null or last_activity < now()-interval '7 days' then
    return false;
  end if;

  if last_activity <= now()-interval '30 minutes' then
    update private.admins set owner_workspace_activity_at=now()
      where user_id=auth.uid() and active and role='owner';
  end if;
  return true;
end
$$;

revoke all on function public.touch_owner_workspace_activity() from public,anon;
grant execute on function public.touch_owner_workspace_activity() to authenticated;