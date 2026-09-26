alter table public.bhandaras
  add column serving_start_time time,
  add column serving_end_time time,
  add column recurrence_starts_on date,
  add column recurrence_ends_on date;

-- Preserve the serving hours and first service date of any existing regular listing.
-- The old ends_at represented the end of one serving session, not an expiry date.
update public.bhandaras
set serving_start_time = (starts_at at time zone 'Asia/Kolkata')::time,
    serving_end_time = (ends_at at time zone 'Asia/Kolkata')::time,
    recurrence_starts_on = (starts_at at time zone 'Asia/Kolkata')::date,
    starts_at = null,
    ends_at = null
where recurring;

alter table public.bhandaras
  alter column starts_at drop not null,
  alter column ends_at drop not null,
  drop constraint if exists bhandaras_check,
  drop constraint if exists bhandaras_check1,
  drop constraint if exists bhandaras_check3,
  add constraint bhandaras_schedule_dates_check check (
    (not recurring
      and starts_at is not null and ends_at is not null
      and ends_at > starts_at and ends_at <= starts_at + interval '7 days'
      and serving_start_time is null and serving_end_time is null
      and recurrence_starts_on is null and recurrence_ends_on is null)
    or
    (recurring
      and starts_at is null and ends_at is null
      and serving_start_time is not null and serving_end_time is not null
      and cardinality(weekdays) > 0
      and (recurrence_starts_on is null or recurrence_ends_on is null
        or recurrence_ends_on >= recurrence_starts_on))
  );

-- Append schedule fields without changing the existing public view column order.
create or replace view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,
 -- The old client still formats these columns. Supply a view-only representative
 -- session while keeping recurring timestamps NULL in the stored row.
 case when recurring then
   ((coalesce(recurrence_starts_on,(now() at time zone 'Asia/Kolkata')::date)::timestamp
     + serving_start_time) at time zone 'Asia/Kolkata')
 else starts_at end as starts_at,
 case when recurring then
   ((coalesce(recurrence_starts_on,(now() at time zone 'Asia/Kolkata')::date)::timestamp
     + serving_start_time) at time zone 'Asia/Kolkata')
   + (serving_end_time-serving_start_time)
   + case when serving_end_time<=serving_start_time then interval '24 hours' else interval '0' end
 else ends_at end as ends_at,
 recurring,weekdays,food,access_info,confirmed_at,serving_ended_at,updated_at,
 serving_start_time,serving_end_time,recurrence_starts_on,recurrence_ends_on
 from public.bhandaras
 where status='approved'
   and (not recurring or
     (verification_expires_at>now()
       and (recurrence_ends_on is null or recurrence_ends_on >= (now() at time zone 'Asia/Kolkata')::date)));

create or replace function public.save_bhandara(
  payload jsonb,
  listing_id uuid default null,
  expected_version integer default null,
  p_request_id uuid default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare b public.bhandaras; result_id uuid;
begin
  if not private.is_contributor() then raise insufficient_privilege; end if;
  if not (select submissions_open from public.site_settings where id) then
    raise exception 'Submissions are temporarily paused';
  end if;
  perform private.assert_keys(payload,array[
    'title','description','organizer','venue','address','locality','city','state','postal_code',
    'latitude','longitude','campus','category','starts_at','ends_at','recurring','weekdays',
    'food','access_info','serving_start_time','serving_end_time','recurrence_starts_on','recurrence_ends_on'
  ]);
  if listing_id is null then
    if p_request_id is null then raise exception 'A request id is required'; end if;
    result_id=gen_random_uuid();
    insert into private.command_idempotency(user_id,request_id)
    values(auth.uid(),$4)
    on conflict (user_id,request_id) do nothing;
    if not found then
      select c.listing_id into result_id from private.command_idempotency c
      where c.user_id=auth.uid() and c.request_id=$4;
      return result_id;
    end if;
  else
    select * into b from public.bhandaras where id=listing_id and contributor_id=auth.uid() for update;
    if not found then raise insufficient_privilege; end if;
    if b.status not in ('draft','changes_requested') or b.version is distinct from expected_version then
      raise exception 'Listing changed. Refresh before editing.' using errcode='40001';
    end if;
  end if;
  b := jsonb_populate_record(b,payload);
  if b.recurring and payload ? 'starts_at' and payload ? 'ends_at'
    and not (payload ?| array['serving_start_time','serving_end_time','recurrence_starts_on','recurrence_ends_on'])
    and b.starts_at is not null and b.ends_at is not null then
    -- Accept the deployed client's old schedule shape at the write boundary.
    b.serving_start_time := (b.starts_at at time zone 'Asia/Kolkata')::time;
    b.serving_end_time := (b.ends_at at time zone 'Asia/Kolkata')::time;
    b.recurrence_starts_on := (b.starts_at at time zone 'Asia/Kolkata')::date;
    b.recurrence_ends_on := null;
    b.starts_at := null;
    b.ends_at := null;
  elsif not b.recurring and not (payload ?| array['serving_start_time','serving_end_time','recurrence_starts_on','recurrence_ends_on']) then
    -- Old clients may also change a recurring draft back to a one-time event.
    b.serving_start_time := null;
    b.serving_end_time := null;
    b.recurrence_starts_on := null;
    b.recurrence_ends_on := null;
  end if;
  if listing_id is null then
    insert into public.bhandaras(
      id,contributor_id,title,description,organizer,venue,address,locality,city,state,postal_code,
      latitude,longitude,campus,category,starts_at,ends_at,recurring,weekdays,food,access_info,
      serving_start_time,serving_end_time,recurrence_starts_on,recurrence_ends_on
    ) values (
      result_id,auth.uid(),b.title,b.description,b.organizer,b.venue,b.address,b.locality,b.city,b.state,b.postal_code,
      b.latitude,b.longitude,b.campus,b.category,b.starts_at,b.ends_at,coalesce(b.recurring,false),coalesce(b.weekdays,'{}'),b.food,b.access_info,
      b.serving_start_time,b.serving_end_time,b.recurrence_starts_on,b.recurrence_ends_on
    );
    update private.command_idempotency c set listing_id=result_id
    where c.user_id=auth.uid() and c.request_id=$4;
  else
    update public.bhandaras set
      title=b.title,description=b.description,organizer=b.organizer,venue=b.venue,address=b.address,
      locality=b.locality,city=b.city,state=b.state,postal_code=b.postal_code,latitude=b.latitude,longitude=b.longitude,
      campus=b.campus,category=b.category,starts_at=b.starts_at,ends_at=b.ends_at,recurring=b.recurring,
      weekdays=b.weekdays,food=b.food,access_info=b.access_info,
      serving_start_time=b.serving_start_time,serving_end_time=b.serving_end_time,
      recurrence_starts_on=b.recurrence_starts_on,recurrence_ends_on=b.recurrence_ends_on,
      version=version+1,updated_at=now()
    where id=listing_id returning id into result_id;
  end if;
  return result_id;
end $$;

create function private.session_start(
  first_start timestamptz,
  repeats boolean,
  days integer[],
  serve_start time,
  serve_end time,
  active_start date,
  active_end date,
  at_time timestamptz
) returns timestamptz language plpgsql stable set search_path='' as $$
declare service_day date; candidate timestamptz; duration interval; day_offset integer;
begin
  if not repeats then return first_start; end if;
  duration = serve_end - serve_start;
  if duration <= interval '0' then duration = duration + interval '24 hours'; end if;
  for day_offset in -1..7 loop
    service_day = (at_time at time zone 'Asia/Kolkata')::date + day_offset;
    if extract(dow from service_day)::integer = any(days)
       and (active_start is null or service_day >= active_start)
       and (active_end is null or service_day <= active_end) then
      candidate = (service_day + serve_start) at time zone 'Asia/Kolkata';
      if candidate + duration > at_time then return candidate; end if;
    end if;
  end loop;
  return 'infinity'::timestamptz;
end $$;
revoke all on function private.session_start(timestamptz,boolean,integer[],time,time,date,date,timestamptz) from public,anon,authenticated;

create or replace function public.confirm_serving(listing_id uuid,ended boolean) returns void
language plpgsql security definer set search_path='' as $$
declare b public.bhandaras; session_start timestamptz; duration interval;
begin
  select * into b from public.bhandaras where id=listing_id and status='approved' for update;
  if not found or not (private.is_admin() or (b.contributor_id=auth.uid() and private.is_contributor())) then raise insufficient_privilege; end if;
  session_start = private.session_start(b.starts_at,b.recurring,b.weekdays,b.serving_start_time,b.serving_end_time,b.recurrence_starts_on,b.recurrence_ends_on,now());
  duration = case when b.recurring then b.serving_end_time-b.serving_start_time else b.ends_at-b.starts_at end;
  if b.recurring and duration <= interval '0' then duration = duration + interval '24 hours'; end if;
  if session_start > now() or (not ended and session_start + duration <= now()) then raise exception 'There is no current serving session'; end if;
  if not ended and b.confirmed_at > now()-interval '15 minutes' then raise exception 'Already confirmed recently'; end if;
  update public.bhandaras
  set confirmed_at=case when not ended then now() else confirmed_at end,
      serving_ended_at=case when ended then now() else null end,
      version=version+1,updated_at=now()
  where id=listing_id;
  if not ended then perform private.notify_listing(b); end if;
end $$;

create or replace function public.search_bhandaras(
  query text default '', area text default null, timing text default 'all',
  food_category text default null, regular_only boolean default false,
  on_date date default null, lat double precision default null,
  lng double precision default null, radius double precision default 3,
  page_number integer default 1
) returns setof public.public_bhandaras
language plpgsql stable security definer set search_path='' as $$
declare today date = (now() at time zone 'Asia/Kolkata')::date;
begin
  if length(query)>100 or timing not in ('all','now','soon','today','upcoming')
     or page_number not between 1 and 1000 or radius not between 1 and 50
     or (lat is null)<>(lng is null) or lat not between -90 and 90 or lng not between -180 and 180
  then raise exception 'Invalid filters'; end if;
  return query
  with schedule as (
    select v as listing,
      private.session_start(v.starts_at,v.recurring,v.weekdays,v.serving_start_time,v.serving_end_time,v.recurrence_starts_on,v.recurrence_ends_on,now()) as session_start,
      case when v.recurring then
        (v.serving_end_time-v.serving_start_time)
          + case when v.serving_end_time<=v.serving_start_time then interval '24 hours' else interval '0' end
      else v.ends_at-v.starts_at end as duration,
      case when lat is not null then
        6371*acos(least(1,greatest(-1,sin(radians(lat))*sin(radians(v.latitude))+cos(radians(lat))*cos(radians(v.latitude))*cos(radians(v.longitude-lng)))))
      else 0 end as distance
    from public.public_bhandaras v
    where (area is null or v.campus=area)
      and (food_category is null or v.category=food_category)
      and (not regular_only or v.recurring)
      and (query='' or to_tsvector('english',v.title||' '||v.venue||' '||v.locality||' '||v.city) @@ websearch_to_tsquery('english',query))
      and (on_date is null
        or (not v.recurring and (v.starts_at at time zone 'Asia/Kolkata')::date<=on_date
          and (v.ends_at at time zone 'Asia/Kolkata')::date>=on_date)
        or (v.recurring and extract(dow from on_date)::integer=any(v.weekdays)
          and (v.recurrence_starts_on is null or v.recurrence_starts_on<=on_date)
          and (v.recurrence_ends_on is null or v.recurrence_ends_on>=on_date)))
  ), windowed as (
    select *,session_start+duration as session_end from schedule
  )
  select (listing).* from windowed w
  where (lat is null or distance<=radius) and
    case timing
      when 'now' then session_start<=now() and session_end>now()
        and (listing).confirmed_at>=greatest(session_start,now()-interval '30 minutes')
        and (listing).confirmed_at<=now()
        and ((listing).serving_ended_at is null or (listing).serving_ended_at<session_start)
      when 'soon' then session_start>now() and session_start<=now()+interval '2 hours'
      when 'today' then
        (not (listing).recurring and ((listing).starts_at at time zone 'Asia/Kolkata')::date=today)
        or ((listing).recurring and extract(dow from today)::integer=any((listing).weekdays)
          and ((listing).recurrence_starts_on is null or (listing).recurrence_starts_on<=today)
          and ((listing).recurrence_ends_on is null or (listing).recurrence_ends_on>=today))
      when 'upcoming' then
        ((listing).recurring and ((listing).recurrence_ends_on is null or (listing).recurrence_ends_on>=today))
        or (not (listing).recurring and (listing).starts_at>now())
      else (listing).recurring or (listing).ends_at>now()
    end
  order by distance,session_start,(listing).id
  limit 13 offset (page_number-1)*12;
end $$;

drop function private.session_start(timestamptz,timestamptz,boolean,integer[],timestamptz);

revoke all on function public.submit_moderator_application(jsonb) from public, anon, authenticated;
grant execute on function public.submit_moderator_application(jsonb) to service_role;
