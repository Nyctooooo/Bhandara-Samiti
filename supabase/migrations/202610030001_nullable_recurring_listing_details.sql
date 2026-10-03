-- Keep unknown details unknown while retaining the existing PIN format check.
alter table public.bhandaras
  alter column postal_code drop not null,
  drop constraint if exists bhandaras_check2,
  drop constraint bhandaras_schedule_dates_check,
  add constraint bhandaras_weekdays_values_check check (
    weekdays <@ array[0,1,2,3,4,5,6] and cardinality(weekdays) <= 7
  ) not valid,
  add constraint bhandaras_schedule_dates_check check (
    (not recurring
      and starts_at is not null and ends_at is not null
      and ends_at > starts_at and ends_at <= starts_at + interval '7 days'
      and serving_start_time is null and serving_end_time is null
      and recurrence_starts_on is null and recurrence_ends_on is null)
    or
    (recurring
      and starts_at is null and ends_at is null
      and ((serving_start_time is null and serving_end_time is null)
        or (serving_start_time is not null and serving_end_time is not null))
      and (serving_start_time_2 is null or serving_start_time is not null)
      and (recurrence_starts_on is null or recurrence_ends_on is null
        or recurrence_ends_on >= recurrence_starts_on))
  );

-- The existing PIN regex accepts NULL but still rejects any non-six-digit value.
-- The existing second-window constraint still requires a complete pair.
-- save_bhandara already accepts explicit NULLs and an empty weekday array;
-- its ownership, idempotency, and payload-key checks are unchanged.
