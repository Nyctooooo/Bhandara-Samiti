create or replace function public.claim_evidence_cleanup()
returns table(id uuid,object_path text)
language plpgsql security definer set search_path='' as $$
begin
  update public.bhandaras
    set status='archived',version=version+1,updated_at=now()
    where not recurring and ends_at<=now() and status in ('approved','pending');

  return query
  with due as (
    select e.id
    from public.submission_evidence e
    join public.bhandaras b on b.id=e.bhandara_id
    where e.state='deleting' or (e.state<>'deleted' and (
      (e.state='uploading' and e.created_at<now()-interval '1 hour') or
      b.status='archived' or
      (b.status in ('rejected','cancelled') and exists (
        select 1
        where (select max(a.created_at) from public.moderation_actions a
          where a.bhandara_id=b.id and a.decision=b.status)
          <= now()-interval '7 days'
      )) or
      (b.recurring and b.status='approved')
    ))
    order by e.created_at
    limit 50
    for update of e skip locked
  )
  update public.submission_evidence e
    set state='deleting',capture_latitude=null,capture_longitude=null,
      accuracy_meters=null,captured_at=null,distance_meters=null
    from due
    where e.id=due.id
    returning e.id,e.object_path;
end
$$;