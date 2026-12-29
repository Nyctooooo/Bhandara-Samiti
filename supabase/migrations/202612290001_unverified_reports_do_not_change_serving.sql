-- Public reports contain a visitor-supplied email address that is not verified.
-- They must not change a live listing's serving window or suppress automatic
-- publishing. Keep report intake and staff review intact; remove only their
-- automatic state-changing effects.
drop trigger if exists reports_evaluate on public.reports;
drop function if exists private.evaluate_reports();

create or replace function private.auto_publish_allowed(contributor uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select count(*)
      from public.moderation_actions m
      join public.bhandaras b on b.id = m.bhandara_id
     where b.contributor_id = contributor
       and m.actor_id is null
       and m.created_at > now() - interval '24 hours'
  ) < 2;
$$;

revoke all on function private.auto_publish_allowed(uuid)
  from public, anon, authenticated;
