-- Location-verified publishing.
--
-- The evidence upload already records where a photo was taken and how far that
-- is from the listing pin. When that photo is close, accurate and recent, a
-- verified contributor's submission can publish itself instead of waiting for a
-- human. Everything else still goes to review.
--
-- This is a deterministic rule, not image recognition: it proves "this photo was
-- taken at the serving point recently", not "this photo shows a bhandara". The
-- owner can switch it off; submissions then always wait for review.

alter table public.site_settings
  add column if not exists auto_verify boolean not null default true;

-- Automatic approvals have no human actor.
alter table public.moderation_actions
  alter column actor_id drop not null;

create or replace function public.set_auto_verify(enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
  update public.site_settings set auto_verify = enabled, updated_at = now() where id;
end $$;

grant execute on function public.set_auto_verify(boolean) to authenticated;

-- One definition of the rule, used by the submit path and by the review screen so
-- the page can never promise something the database will not do.
create or replace function public.evidence_publishes_automatically(p_bhandara_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.submission_evidence e
      join public.bhandaras b on b.id = e.bhandara_id
     where e.bhandara_id = p_bhandara_id
       and (b.contributor_id = auth.uid() or private.is_admin())
       and e.state = 'available'
       and not e.duplicate
       and e.distance_meters is not null and e.distance_meters <= 150
       and e.accuracy_meters is not null and e.accuracy_meters <= 100
       and e.captured_at > now() - interval '6 hours'
  );
$$;

grant execute on function public.evidence_publishes_automatically(uuid) to authenticated;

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
    verified_photo := public.evidence_publishes_automatically(b.id);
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
