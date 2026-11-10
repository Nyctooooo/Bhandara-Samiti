-- Two guards around the fast lanes.
--
-- 1. Location-verified publishing is capped and revoked: a contributor can
--    auto-publish at most two listings a day, and never while an open report
--    stands against one of their listings.
-- 2. Visitors can retire a listing: three distinct open reports within a day
--    clear its confirmation, and reports saying it was cancelled or fake end the
--    serving window.

create or replace function private.auto_publish_allowed(contributor uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    not exists (
      select 1
        from public.reports r
        join public.bhandaras b on b.id = r.bhandara_id
       where b.contributor_id = contributor
         and r.status in ('open', 'reviewing')
    )
    and (
      select count(*)
        from public.moderation_actions m
        join public.bhandaras b on b.id = m.bhandara_id
       where b.contributor_id = contributor
         and m.actor_id is null
         and m.created_at > now() - interval '24 hours'
    ) < 2;
$$;

revoke all on function private.auto_publish_allowed(uuid) from public, anon, authenticated;

create or replace function public.submit_bhandara(listing_id uuid, expected_version integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare b public.bhandaras; verified_photo boolean;
begin
  if not private.is_contributor() then raise insufficient_privilege; end if;
  if not (select submissions_open from public.site_settings where id) then
    raise exception 'Submissions are temporarily paused';
  end if;
  update public.bhandaras
     set status = 'pending', version = version + 1, updated_at = now()
   where id = listing_id
     and contributor_id = auth.uid()
     and status in ('draft', 'changes_requested')
     and version = expected_version
     and (recurring or ends_at > now())
   returning * into b;
  if not found then
    raise exception 'Listing unavailable, expired, or changed' using errcode = '40001';
  end if;

  if (select auto_verify from public.site_settings where id) then
    verified_photo := public.evidence_publishes_automatically(b.id)
      and private.auto_publish_allowed(b.contributor_id);
    if verified_photo then
      update public.bhandaras
         set status = 'approved', approved_at = now(), version = version + 1, updated_at = now()
       where id = b.id
       returning * into b;
      insert into public.moderation_actions (bhandara_id, actor_id, decision, feedback, private_note)
      values (
        b.id,
        null,
        'approved',
        'Published automatically: the photo was taken at the serving point.',
        'auto_verify: evidence within 150 m, accuracy <= 100 m, captured within 6 h'
      );
      perform private.notify_listing(b);
    end if;
  end if;
end $$;

create or replace function private.evaluate_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare reports_today int; serious_today int;
begin
  select count(distinct lower(reporter_email)),
         count(distinct lower(reporter_email)) filter (where reason in ('event cancelled', 'fake listing'))
    into reports_today, serious_today
    from public.reports
   where bhandara_id = new.bhandara_id
     and status = 'open'
     and created_at > now() - interval '24 hours';

  if reports_today >= 3 then
    update public.bhandaras
       set confirmed_at = null,
           serving_ended_at = case
             when serious_today >= 2 and serving_ended_at is null then now()
             else serving_ended_at
           end,
           version = version + 1,
           updated_at = now()
     where id = new.bhandara_id;
  end if;
  return new;
end $$;

revoke all on function private.evaluate_reports() from public, anon, authenticated;

drop trigger if exists reports_evaluate on public.reports;
create trigger reports_evaluate
  after insert on public.reports
  for each row execute function private.evaluate_reports();
