-- In addition to AAL2, each admin operation requires an active, unexpired Auth session.
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((auth.jwt()->>'aal')='aal2',false)
 and exists(select 1 from private.admins where user_id=auth.uid() and active)
 and exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
   and s.created_at>now()-interval '12 hours' and (s.not_after is null or s.not_after>now()))
$$;
