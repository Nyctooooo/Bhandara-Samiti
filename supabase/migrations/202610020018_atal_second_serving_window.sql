alter table public.bhandaras
  add column serving_start_time_2 time,
  add column serving_end_time_2 time,
  add constraint bhandaras_second_serving_window_check check (
    (serving_start_time_2 is null and serving_end_time_2 is null)
    or (recurring and serving_start_time_2 is not null and serving_end_time_2 is not null)
  );

create or replace view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,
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