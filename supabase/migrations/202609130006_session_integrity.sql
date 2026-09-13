create function private.session_start(first_start timestamptz,first_end timestamptz,repeats boolean,days integer[],at_time timestamptz) returns timestamptz language plpgsql stable set search_path='' as $$
declare local_day date; candidate timestamptz; duration interval;
begin
 if not repeats or at_time<first_start then return first_start; end if;
 local_day=(at_time at time zone 'Asia/Kolkata')::date;
 duration=first_end-first_start;
 candidate=((local_day-1)+(first_start at time zone 'Asia/Kolkata')::time) at time zone 'Asia/Kolkata';
 if extract(dow from local_day-1)::integer=any(days) and candidate+duration>at_time and candidate>=first_start then return candidate; end if;
 if extract(dow from local_day)::integer=any(days) then return (local_day+(first_start at time zone 'Asia/Kolkata')::time) at time zone 'Asia/Kolkata'; end if;
 return 'infinity'::timestamptz;
end $$;
revoke all on function private.session_start(timestamptz,timestamptz,boolean,integer[],timestamptz) from public,anon,authenticated;

create or replace function public.confirm_serving(listing_id uuid,ended boolean) returns void language plpgsql security definer set search_path='' as $$
declare b public.bhandaras; session_start timestamptz;
begin
 select * into b from public.bhandaras where id=listing_id and status='approved' for update;
 if not found or not (private.is_admin() or (b.contributor_id=auth.uid() and private.is_contributor())) then raise insufficient_privilege; end if;
 session_start=private.session_start(b.starts_at,b.ends_at,b.recurring,b.weekdays,now());
 if session_start>now() or (not ended and session_start+(b.ends_at-b.starts_at)<=now()) then raise exception 'There is no current serving session'; end if;
 if not ended and b.confirmed_at>now()-interval '15 minutes' then raise exception 'Already confirmed recently'; end if;
 update public.bhandaras set confirmed_at=case when not ended then now() else confirmed_at end,serving_ended_at=case when ended then now() else null end,version=version+1,updated_at=now() where id=listing_id;
 if not ended then perform private.notify_listing(b); end if;
end $$;

create or replace function public.my_access() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('admin',private.is_admin(),'adminEligible',exists(select 1 from private.admins where user_id=auth.uid() and active),'contributor',private.is_contributor(),
 'sessionActive',exists(select 1 from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid() and s.created_at>now()-interval '12 hours' and (s.not_after is null or s.not_after>now())))
$$;

create or replace function public.search_bhandaras(query text default '',area text default null,timing text default 'all',food_category text default null,regular_only boolean default false,on_date date default null,lat double precision default null,lng double precision default null,radius double precision default 3,page_number integer default 1)
returns setof public.public_bhandaras language plpgsql stable security definer set search_path='' as $$
begin
 if length(query)>100 or timing not in ('all','now','soon','today','upcoming') or page_number not between 1 and 1000 or radius not between 1 and 50 or (lat is null)<>(lng is null) or lat not between -90 and 90 or lng not between -180 and 180 then raise exception 'Invalid filters'; end if;
 return query
 with schedule as (
 select v as listing,
 private.session_start(v.starts_at,v.ends_at,v.recurring,v.weekdays,now()) as session_start,
 case when lat is not null then 6371*acos(least(1,greatest(-1,sin(radians(lat))*sin(radians(v.latitude))+cos(radians(lat))*cos(radians(v.latitude))*cos(radians(v.longitude-lng))))) else 0 end as distance
 from public.public_bhandaras v
 where (area is null or v.campus=area) and (food_category is null or v.category=food_category)
 and (not regular_only or v.recurring)
 and (query='' or to_tsvector('english',v.title||' '||v.venue||' '||v.locality||' '||v.city) @@ websearch_to_tsquery('english',query))
 and (on_date is null or (not v.recurring and (v.starts_at at time zone 'Asia/Kolkata')::date<=on_date and (v.ends_at at time zone 'Asia/Kolkata')::date>=on_date) or (v.recurring and extract(dow from on_date)::int=any(v.weekdays)))
 ), windowed as (select *,session_start+((listing).ends_at-(listing).starts_at) as session_end from schedule)
 select (listing).* from windowed w
 where (lat is null or distance<=radius) and
 case timing
 when 'now' then session_start<=now() and session_end>now() and (listing).confirmed_at>=greatest(session_start,now()-interval '30 minutes') and (listing).confirmed_at<=now() and ((listing).serving_ended_at is null or (listing).serving_ended_at<session_start)
 when 'soon' then session_start>now() and session_start<=now()+interval '2 hours'
 when 'today' then session_start<'infinity'::timestamptz and (session_start at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date
 when 'upcoming' then (listing).recurring or (listing).starts_at>now()
 else (listing).recurring or (listing).ends_at>now() end
 order by distance,session_start,(listing).id
 limit 13 offset (page_number-1)*12;
end $$;
