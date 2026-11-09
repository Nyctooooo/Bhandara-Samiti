-- One-off bhandaras should leave discovery once they have finished, without
-- anyone deleting them by hand. Recurring meals are never touched: a daily
-- langar is not "over".

create or replace function public.expire_finished_events(grace_hours integer default 6)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare affected integer;
begin
  if grace_hours < 0 or grace_hours > 168 then
    raise exception 'Invalid grace window';
  end if;
  update public.bhandaras
     set status = 'archived',
         version = version + 1,
         updated_at = now()
   where status = 'approved'
     and recurring = false
     and ends_at is not null
     and ends_at < now() - make_interval(hours => grace_hours);
  get diagnostics affected = row_count;
  return affected;
end $$;

revoke all on function public.expire_finished_events(integer) from public;
grant execute on function public.expire_finished_events(integer) to service_role;
