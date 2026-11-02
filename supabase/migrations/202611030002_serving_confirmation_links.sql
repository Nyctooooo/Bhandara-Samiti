-- One-tap serving confirmation for hosts who have no account.
--
-- The public flow is: staff mint a link for a listing, send it to the host, the
-- host opens /confirm/<token> and taps "we are serving" or "not serving today".
-- Each link is single-use and expires, so a forwarded link cannot confirm twice.
-- All rules mirror public.confirm_serving: the same session window decides
-- whether a confirmation is meaningful.

create table if not exists private.confirmation_links (
  token uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.bhandaras(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  response text check (response in ('serving', 'not_serving'))
);

alter table private.confirmation_links enable row level security;
revoke all on private.confirmation_links from anon, authenticated;

create index if not exists confirmation_links_listing_idx
  on private.confirmation_links (listing_id, used_at);

-- Returns an existing live link when there is one, so opening the review page
-- repeatedly does not grow the table.
create or replace function public.mint_confirmation_link(p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare minted uuid;
begin
  if not (private.is_admin() or private.is_contributor()) then
    raise insufficient_privilege;
  end if;
  if not exists (select 1 from public.bhandaras where id = p_listing_id) then
    raise exception 'Unknown listing';
  end if;
  select l.token into minted
    from private.confirmation_links l
   where l.listing_id = p_listing_id
     and l.used_at is null
     and l.expires_at > now()
   order by l.created_at desc
   limit 1;
  if minted is not null then
    return minted;
  end if;
  insert into private.confirmation_links (listing_id, expires_at)
  values (p_listing_id, now() + interval '21 days')
  returning token into minted;
  return minted;
end $$;

-- What the public page may show for a token: nothing more than the venue text.
create or replace function public.confirmation_target(link_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare link private.confirmation_links; listing public.bhandaras;
begin
  select * into link from private.confirmation_links where token = link_token;
  if not found then
    return jsonb_build_object('state', 'unknown');
  end if;
  if link.used_at is not null then
    return jsonb_build_object('state', 'used', 'response', link.response);
  end if;
  if link.expires_at < now() then
    return jsonb_build_object('state', 'expired');
  end if;
  select * into listing
    from public.bhandaras
   where id = link.listing_id and status = 'approved';
  if not found then
    return jsonb_build_object('state', 'closed');
  end if;
  return jsonb_build_object(
    'state', 'open',
    'title', listing.title,
    'venue', listing.venue,
    'locality', listing.locality,
    'slug', listing.slug,
    'confirmed_at', listing.confirmed_at
  );
end $$;

create or replace function public.confirm_serving_via_link(link_token uuid, ended boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  link private.confirmation_links;
  listing public.bhandaras;
  session_start timestamptz;
  duration interval;
begin
  select * into link from private.confirmation_links where token = link_token for update;
  if not found then
    raise exception 'Unknown confirmation link';
  end if;
  if link.used_at is not null then
    raise exception 'This confirmation was already recorded';
  end if;
  if link.expires_at < now() then
    raise exception 'This confirmation link has expired';
  end if;

  select * into listing
    from public.bhandaras
   where id = link.listing_id and status = 'approved'
   for update;
  if not found then
    raise exception 'This listing is no longer public';
  end if;

  session_start = private.session_start(
    listing.starts_at, listing.recurring, listing.weekdays,
    listing.serving_start_time, listing.serving_end_time,
    listing.recurrence_starts_on, listing.recurrence_ends_on, now()
  );
  if session_start is null then
    raise exception 'This listing has no confirmed schedule yet';
  end if;
  duration = case when listing.recurring
    then listing.serving_end_time - listing.serving_start_time
    else listing.ends_at - listing.starts_at end;
  if listing.recurring and duration <= interval '0' then
    duration = duration + interval '24 hours';
  end if;

  if not ended then
    if session_start > now() + interval '3 hours' then
      raise exception 'There is no serving session nearby to confirm';
    end if;
    if session_start <= now() and session_start + duration <= now() then
      raise exception 'That serving session has already ended';
    end if;
  end if;

  update public.bhandaras
     set confirmed_at = case when not ended then now() else confirmed_at end,
         serving_ended_at = case when ended then now() else null end,
         version = version + 1,
         updated_at = now()
   where id = listing.id;

  update private.confirmation_links
     set used_at = now(),
         response = case when ended then 'not_serving' else 'serving' end
   where token = link_token;

  if not ended then
    perform private.notify_listing(listing);
  end if;

  return listing.slug;
end $$;

grant execute on function public.mint_confirmation_link(uuid) to authenticated;
grant execute on function public.confirmation_target(uuid) to anon, authenticated;
grant execute on function public.confirm_serving_via_link(uuid, boolean) to anon, authenticated;
