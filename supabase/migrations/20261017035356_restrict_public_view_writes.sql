-- Public projections are read-only. Their postgres-owned, security-barrier
-- definitions do not make inherited/default write grants safe.
-- Keep the existing service_role ACL and view definitions unchanged.
begin;

revoke all privileges on table public.public_bhandaras, public.public_images
  from public, anon, authenticated;
grant select on table public.public_bhandaras, public.public_images
  to anon, authenticated;

commit;
