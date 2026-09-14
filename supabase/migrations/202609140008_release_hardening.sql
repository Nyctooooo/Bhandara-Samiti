-- Forward-only release hardening. Apply only after a reviewed live-schema comparison.
create table if not exists private.command_idempotency (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  listing_id uuid references public.bhandaras(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

create function private.rate_limit_write() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is not null and not public.consume_rate_limit(
    'rpc:' || auth.uid()::text || ':' || tg_table_name, 40, 300
  ) then
    raise exception 'Too many requests' using errcode='P0001';
  end if;
  return new;
end $$;

create trigger rate_limit_profile_write
before insert or update on public.profiles
for each row execute function private.rate_limit_write();
create trigger rate_limit_contributor_write
before insert or update on public.contributors
for each row execute function private.rate_limit_write();
create trigger rate_limit_bhandara_write
before insert or update on public.bhandaras
for each row execute function private.rate_limit_write();
create trigger rate_limit_alert_write
before insert or update on public.alert_preferences
for each row execute function private.rate_limit_write();
create trigger rate_limit_settings_write
before insert or update on public.site_settings
for each row execute function private.rate_limit_write();

alter table public.profiles add constraint profiles_display_name_nonblank
check (btrim(display_name) = display_name and length(btrim(display_name)) between 1 and 100) not valid;
alter table public.contributors add constraint contributors_text_nonblank
check (
  btrim(organization) = organization and length(btrim(organization)) between 2 and 160 and
  btrim(motivation) = motivation and length(btrim(motivation)) between 20 and 2000
) not valid;
alter table public.contributors add constraint contributors_phone_valid
check (
  btrim(phone) = phone and phone ~ '^\+?[0-9][0-9 -]*$' and
  length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15
) not valid;
alter table public.bhandaras add constraint bhandaras_text_nonblank
check (
  btrim(title) = title and length(btrim(title)) between 5 and 120 and
  btrim(description) = description and length(btrim(description)) between 20 and 4000 and
  btrim(organizer) = organizer and length(btrim(organizer)) between 2 and 160 and
  btrim(venue) = venue and length(btrim(venue)) between 2 and 160 and
  btrim(address) = address and length(btrim(address)) between 5 and 300 and
  btrim(locality) = locality and length(btrim(locality)) between 2 and 100 and
  btrim(city) = city and length(btrim(city)) between 2 and 100 and
  btrim(state) = state and length(btrim(state)) between 2 and 100 and
  btrim(food) = food and length(btrim(food)) between 2 and 500 and
  btrim(access_info) = access_info and length(btrim(access_info)) between 2 and 1000
) not valid;

drop function public.save_bhandara(jsonb,uuid,integer);

create function public.save_bhandara(
  payload jsonb,
  listing_id uuid default null,
  expected_version integer default null,
  p_request_id uuid default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  b public.bhandaras;
  result_id uuid;
begin
  if not private.is_contributor() then raise insufficient_privilege; end if;
  if not (select submissions_open from public.site_settings where id) then
    raise exception 'Submissions are temporarily paused';
  end if;
  perform private.assert_keys(payload,array['title','description','organizer','venue','address','locality','city','state','postal_code','latitude','longitude','campus','category','starts_at','ends_at','recurring','weekdays','food','access_info']);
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
  if listing_id is null then
    insert into public.bhandaras(id,contributor_id,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,starts_at,ends_at,recurring,weekdays,food,access_info)
    values(result_id,auth.uid(),b.title,b.description,b.organizer,b.venue,b.address,b.locality,b.city,b.state,b.postal_code,b.latitude,b.longitude,b.campus,b.category,b.starts_at,b.ends_at,coalesce(b.recurring,false),coalesce(b.weekdays,'{}'),b.food,b.access_info);
    update private.command_idempotency c
    set listing_id=result_id
    where c.user_id=auth.uid() and c.request_id=$4;
  else
    update public.bhandaras set title=b.title,description=b.description,organizer=b.organizer,venue=b.venue,address=b.address,locality=b.locality,city=b.city,state=b.state,postal_code=b.postal_code,latitude=b.latitude,longitude=b.longitude,campus=b.campus,category=b.category,starts_at=b.starts_at,ends_at=b.ends_at,recurring=b.recurring,weekdays=b.weekdays,food=b.food,access_info=b.access_info,version=version+1,updated_at=now() where id=listing_id returning id into result_id;
  end if;
  return result_id;
end $$;

grant execute on function public.save_bhandara(jsonb,uuid,integer,uuid) to authenticated;

create or replace function public.search_bhandaras(query text default '',area text default null,timing text default 'all',food_category text default null,regular_only boolean default false,on_date date default null,lat double precision default null,lng double precision default null,radius double precision default 3,page_number integer default 1)
returns setof public.public_bhandaras language plpgsql stable security definer set search_path='' as $$
begin
  if length(query)>100 or timing not in ('all','now','soon','today','upcoming') or page_number not between 1 and 1000 or radius not between 1 and 50 or (lat is null)<>(lng is null) or lat not between -90 and 90 or lng not between -180 and 180 then raise exception 'Invalid filters'; end if;
  return query
  with schedule as (
    select v as listing,
    case when v.recurring then
      case when extract(dow from (now() at time zone 'Asia/Kolkata')-interval '1 day')::int=any(v.weekdays)
        and (((now() at time zone 'Asia/Kolkata')::date-1 + (v.starts_at at time zone 'Asia/Kolkata')::time) at time zone 'Asia/Kolkata')+(v.ends_at-v.starts_at)>now()
        then ((now() at time zone 'Asia/Kolkata')::date-1 + (v.starts_at at time zone 'Asia/Kolkata')::time) at time zone 'Asia/Kolkata'
        when extract(dow from now() at time zone 'Asia/Kolkata')::int=any(v.weekdays)
        then ((now() at time zone 'Asia/Kolkata')::date + (v.starts_at at time zone 'Asia/Kolkata')::time) at time zone 'Asia/Kolkata'
        else 'infinity'::timestamptz end
    else v.starts_at end as session_start,
    case when lat is not null then 6371*acos(least(1,greatest(-1,sin(radians(lat))*sin(radians(v.latitude))+cos(radians(lat))*cos(radians(v.latitude))*cos(radians(v.longitude-lng))))) else 0 end as distance
    from public.public_bhandaras v
    where (area is null or v.campus=area) and (food_category is null or v.category=food_category)
      and (not regular_only or v.recurring)
      and (query='' or to_tsvector('english',v.title||' '||v.venue||' '||v.locality||' '||v.city) @@ websearch_to_tsquery('english',query))
      and (on_date is null or (not v.recurring and (v.starts_at at time zone 'Asia/Kolkata')::date<=on_date and (v.ends_at at time zone 'Asia/Kolkata')::date>=on_date) or (v.recurring and (v.starts_at at time zone 'Asia/Kolkata')::date<=on_date and extract(dow from on_date)::int=any(v.weekdays)))
  ), windowed as (select *,session_start+((listing).ends_at-(listing).starts_at) as session_end from schedule)
  select (listing).* from windowed w
  where (lat is null or distance<=radius) and
    case timing
      when 'now' then session_start<=now() and session_end>now() and (listing).confirmed_at>=greatest(session_start,now()-interval '30 minutes') and (listing).confirmed_at<=now() and ((listing).serving_ended_at is null or (listing).serving_ended_at<session_start)
      when 'soon' then session_start>now() and session_start<=now()+interval '2 hours'
      when 'today' then session_start<'infinity'::timestamptz and (session_start at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date
      when 'upcoming' then (listing).recurring or (listing).starts_at>now()
      else (listing).recurring or (listing).ends_at>now()
    end
  order by distance,session_start,(listing).id limit 13 offset (page_number-1)*12;
end $$;
