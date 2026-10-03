create function public.moderation_recent_terminal_queue()
returns table(id uuid,title text,status text,created_at timestamptz,decision_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.can_moderate() then raise insufficient_privilege; end if;

  return query
  select recent.id,recent.title,recent.status,recent.created_at,recent.decision_at
  from (
    select distinct on (b.id)
      b.id,b.title,b.status,b.created_at,a.created_at as decision_at
    from public.moderation_actions a
    join public.bhandaras b on b.id=a.bhandara_id
    where b.status in ('approved','rejected','archived','cancelled')
      and a.decision=b.status
      and a.created_at >= now()-interval '1 hour'
      and a.created_at <= now()
    order by b.id,a.created_at desc
  ) recent
  order by recent.decision_at desc
  limit 20;
end
$$;

revoke all on function public.moderation_recent_terminal_queue() from public,anon;
grant execute on function public.moderation_recent_terminal_queue() to authenticated;