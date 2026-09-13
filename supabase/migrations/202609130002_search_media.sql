create function public.search_bhandaras(query text default '',area text default null,timing text default 'all',food_category text default null,regular_only boolean default false,on_date date default null,lat double precision default null,lng double precision default null,radius double precision default 3,page_number integer default 1)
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
revoke all on function public.search_bhandaras(text,text,text,text,boolean,date,double precision,double precision,double precision,integer) from public;
grant execute on function public.search_bhandaras(text,text,text,text,boolean,date,double precision,double precision,double precision,integer) to anon,authenticated;

create function public.register_image(actor uuid,listing_id uuid,object_path text,alt text) returns uuid language plpgsql security definer set search_path='' as $$
 declare image_id uuid;
 begin
 perform 1 from public.bhandaras b join public.contributors c on c.id=b.contributor_id where b.id=listing_id and c.id=actor and c.status='verified' and b.status in ('draft','changes_requested') for update of b;
 if not found then raise insufficient_privilege; end if;
 if (select count(*) from public.bhandara_images where bhandara_id=listing_id)>=5 then raise exception 'Maximum 5 images'; end if;
 if object_path not like actor::text||'/'||listing_id::text||'/%' or object_path not like '%.webp' then raise exception 'Invalid image path'; end if;
 insert into public.bhandara_images(bhandara_id,object_path,alt) values(listing_id,object_path,alt) returning id into image_id; return image_id;
 end $$;
create function public.remove_image(actor uuid,image_id uuid) returns text language plpgsql security definer set search_path='' as $$
 declare object_key text;
 begin
 select i.object_path into object_key from public.bhandara_images i join public.bhandaras b on b.id=i.bhandara_id join public.contributors c on c.id=b.contributor_id where i.id=image_id and c.id=actor and c.status='verified' and b.status in ('draft','changes_requested') for update of b;
 if not found then raise insufficient_privilege; end if;
 delete from public.bhandara_images where id=image_id; return object_key;
 end $$;
create function public.media_path(image_id uuid,actor uuid default null,admin_access boolean default false) returns text language sql stable security definer set search_path='' as $$
 select i.object_path from public.bhandara_images i join public.bhandaras b on b.id=i.bhandara_id where i.id=image_id and (b.status='approved' or b.contributor_id=actor or (admin_access and exists(select 1 from private.admins where user_id=actor and active)))
$$;
create function public.save_push(actor uuid,subscription jsonb) returns void language plpgsql security definer set search_path='' as $$
 begin
 if not exists(select 1 from auth.users where id=actor) then raise insufficient_privilege; end if;
 if (select count(*) from private.push_subscriptions where user_id=actor)>=5 and not exists(select 1 from private.push_subscriptions where user_id=actor and endpoint=subscription->>'endpoint') then raise exception 'Maximum 5 devices'; end if;
 insert into private.push_subscriptions(user_id,endpoint,subscription) values(actor,subscription->>'endpoint',subscription)
 on conflict(endpoint) do update set subscription=excluded.subscription where private.push_subscriptions.user_id=actor;
 end $$;
create function public.remove_push(actor uuid,endpoint text) returns void language sql security definer set search_path='' as $$
 delete from private.push_subscriptions where user_id=actor and private.push_subscriptions.endpoint=remove_push.endpoint
$$;
create function public.claim_push_jobs() returns jsonb language plpgsql security definer set search_path='' as $$
 declare result jsonb;
 begin
 with jobs as(select id from private.push_jobs where delivered_at is null and available_at<=now() and (lease_until is null or lease_until<now()) and attempts<5 order by available_at for update skip locked limit 25), claimed as (
 update private.push_jobs j set lease_until=now()+interval '5 minutes',attempts=attempts+1 from jobs where j.id=jobs.id returning j.*)
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',n.title,'slug',b.slug,'subscriptions',coalesce((select jsonb_agg(s.subscription) from private.push_subscriptions s join public.alert_preferences p on p.user_id=s.user_id and p.enabled where s.user_id=n.user_id),'[]'::jsonb))),'[]'::jsonb)
 into result from claimed c join public.notifications n on n.id=c.notification_id left join public.bhandaras b on b.id=n.bhandara_id;
 return result; end $$;
create function public.finish_push_job(job_id uuid,success boolean) returns void language sql security definer set search_path='' as $$
 update private.push_jobs set delivered_at=case when success then now() else null end,lease_until=null,available_at=now()+interval '15 minutes' where id=job_id
$$;
create function public.expire_push(endpoint text) returns void language sql security definer set search_path='' as $$ delete from private.push_subscriptions where private.push_subscriptions.endpoint=expire_push.endpoint $$;
create function public.maintenance() returns void language plpgsql security definer set search_path='' as $$
 begin
 delete from private.rate_limits where window_start<now()-interval '2 days';
 delete from private.push_jobs where delivered_at<now()-interval '7 days' or (attempts>=5 and available_at<now()-interval '30 days');
 delete from public.notifications where created_at<now()-interval '90 days';
 end $$;
revoke all on function public.register_image(uuid,uuid,text,text),public.remove_image(uuid,uuid),public.media_path(uuid,uuid,boolean),public.save_push(uuid,jsonb),public.remove_push(uuid,text),public.claim_push_jobs(),public.finish_push_job(uuid,boolean),public.expire_push(text),public.maintenance() from public,anon,authenticated;
grant execute on function public.register_image(uuid,uuid,text,text),public.remove_image(uuid,uuid),public.media_path(uuid,uuid,boolean),public.save_push(uuid,jsonb),public.remove_push(uuid,text),public.claim_push_jobs(),public.finish_push_job(uuid,boolean),public.expire_push(text),public.maintenance() to service_role;
