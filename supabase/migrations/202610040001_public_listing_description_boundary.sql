-- Keep the original description on bhandaras for staff while projecting only
-- visitor-facing lines from imported workbook descriptions to anonymous users.
create function private.public_listing_description(raw text)
returns text language sql immutable strict set search_path='' as $$
  select case
    when raw ~* '(Workbook record:|Evidence type:|Evidence date/freshness:|Unverified fields/limitations:|Source locator:|Web checked on:|Source URLs:)'
      then coalesce((
        select string_agg(btrim(line, E' \t\r'), E'\n' order by ordinal)
        from regexp_split_to_table(replace(raw, E'\r\n', E'\n'), E'\n')
          with ordinality as lines(line, ordinal)
        where btrim(line, E' \t\r') ~* '^(Serving|Recurrence|Price [(]INR[)]):'
          and btrim(line, E' \t\r') !~* '(Workbook record:|Evidence type:|Evidence date/freshness:|Unverified fields/limitations:|Source locator:|Web checked on:|Source URLs:)'
      ), '')
    else raw
  end
$$;

revoke all on function private.public_listing_description(text) from public;
-- View readers need EXECUTE, but anon has no USAGE on the private schema and
-- cannot call the helper directly or read the underlying bhandaras table.
grant execute on function private.public_listing_description(text) to anon, authenticated;

-- Preserve the existing view columns and order: search_bhandaras returns this
-- view's row type, and older clients still use its schedule compatibility fields.
create or replace view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,private.public_listing_description(description) as description,
 organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,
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
