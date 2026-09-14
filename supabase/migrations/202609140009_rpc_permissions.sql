-- Explicit least-privilege ACL for the hardened save RPC.
revoke execute on function public.save_bhandara(jsonb,uuid,integer,uuid) from public,anon;
grant execute on function public.save_bhandara(jsonb,uuid,integer,uuid) to authenticated,service_role;
