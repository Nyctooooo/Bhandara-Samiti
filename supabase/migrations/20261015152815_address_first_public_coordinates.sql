-- The public catalogue has no per-venue coordinate verification flag. Keep
-- stored coordinates available to staff while suppressing every public pin.
-- Preserve the view's column names, order, types, schedule compatibility and
-- approved/recurrence visibility rules for existing clients.
begin;

create or replace view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,private.public_listing_description(description) as description,
 organizer,venue,address,locality,city,state,postal_code,
 null::double precision as latitude,null::double precision as longitude,campus,category,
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
 serving_start_time,serving_end_time,recurrence_starts_on,recurrence_ends_on,
 serving_start_time_2,serving_end_time_2
 from public.bhandaras
 where status='approved'
   and (not recurring or
     (verification_expires_at>now()
       and (recurrence_ends_on is null or recurrence_ends_on >= (now() at time zone 'Asia/Kolkata')::date)));

-- This legacy RPC previously calculated distance from the public view. Reject
-- coordinate searches explicitly rather than silently returning zero results
-- after the view hides coordinates. Text, area, date and time search remain.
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
  if lat is not null or lng is not null then
    raise exception 'Coordinate search is unavailable; use venue or area filters' using errcode='22023';
  end if;
  if length(query)>100 or timing not in ('all','now','soon','today','upcoming')
     or page_number not between 1 and 1000 or radius not between 1 and 50
  then raise exception 'Invalid filters'; end if;
  return query
  with schedule as (
    select v as listing,
      private.session_start(v.starts_at,v.recurring,v.weekdays,v.serving_start_time,v.serving_end_time,v.recurrence_starts_on,v.recurrence_ends_on,now()) as session_start,
      case when v.recurring then
        (v.serving_end_time-v.serving_start_time)
          + case when v.serving_end_time<=v.serving_start_time then interval '24 hours' else interval '0' end
      else v.ends_at-v.starts_at end as duration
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
  where case timing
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
  order by session_start,(listing).id
  limit 13 offset (page_number-1)*12;
end $$;

commit;
