create or replace function public.save_bhandara(
  payload jsonb,
  listing_id uuid default null,
  expected_version integer default null,
  p_request_id uuid default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  b public.bhandaras;
  result_id uuid;
begin
  if not private.is_contributor() then
    raise insufficient_privilege;
  end if;

  if not (select submissions_open from public.site_settings where id) then
    raise exception 'Submissions are temporarily paused';
  end if;

  perform private.assert_keys(payload,array[
    'title','description','organizer','venue','address','locality','city','state','postal_code',
    'latitude','longitude','campus','category','starts_at','ends_at','recurring','weekdays',
    'food','access_info',
    'serving_start_time','serving_end_time',
    'serving_start_time_2','serving_end_time_2',
    'recurrence_starts_on','recurrence_ends_on'
  ]);

  if listing_id is null then
    if p_request_id is null then
      raise exception 'A request id is required';
    end if;

    result_id=gen_random_uuid();

    insert into private.command_idempotency(user_id,request_id)
    values(auth.uid(),$4)
    on conflict (user_id,request_id) do nothing;

    if not found then
      select c.listing_id into result_id
      from private.command_idempotency c
      where c.user_id=auth.uid()
        and c.request_id=$4;

      return result_id;
    end if;
  else
    select * into b
    from public.bhandaras
    where id=listing_id
      and contributor_id=auth.uid()
    for update;

    if not found then
      raise insufficient_privilege;
    end if;

    if b.status not in ('draft','changes_requested')
       or b.version is distinct from expected_version then
      raise exception 'Listing changed. Refresh before editing.'
        using errcode='40001';
    end if;
  end if;

  b := jsonb_populate_record(b,payload);

  if b.recurring
     and payload ? 'starts_at'
     and payload ? 'ends_at'
     and not (
       payload ?| array[
         'serving_start_time',
         'serving_end_time',
         'serving_start_time_2',
         'serving_end_time_2',
         'recurrence_starts_on',
         'recurrence_ends_on'
       ]
     )
     and b.starts_at is not null
     and b.ends_at is not null then

    -- Backward compatibility for the deployed client's old schedule shape.
    b.serving_start_time := (b.starts_at at time zone 'Asia/Kolkata')::time;
    b.serving_end_time := (b.ends_at at time zone 'Asia/Kolkata')::time;
    b.serving_start_time_2 := null;
    b.serving_end_time_2 := null;
    b.recurrence_starts_on := (b.starts_at at time zone 'Asia/Kolkata')::date;
    b.recurrence_ends_on := null;
    b.starts_at := null;
    b.ends_at := null;

  elsif not b.recurring
        and not (
          payload ?| array[
            'serving_start_time',
            'serving_end_time',
            'serving_start_time_2',
            'serving_end_time_2',
            'recurrence_starts_on',
            'recurrence_ends_on'
          ]
        ) then

    -- Old clients may change a recurring draft back to a one-time event.
    b.serving_start_time := null;
    b.serving_end_time := null;
    b.serving_start_time_2 := null;
    b.serving_end_time_2 := null;
    b.recurrence_starts_on := null;
    b.recurrence_ends_on := null;
  end if;

  if listing_id is null then
    insert into public.bhandaras(
      id,
      contributor_id,
      title,
      description,
      organizer,
      venue,
      address,
      locality,
      city,
      state,
      postal_code,
      latitude,
      longitude,
      campus,
      category,
      starts_at,
      ends_at,
      recurring,
      weekdays,
      food,
      access_info,
      serving_start_time,
      serving_end_time,
      serving_start_time_2,
      serving_end_time_2,
      recurrence_starts_on,
      recurrence_ends_on
    ) values (
      result_id,
      auth.uid(),
      b.title,
      b.description,
      b.organizer,
      b.venue,
      b.address,
      b.locality,
      b.city,
      b.state,
      b.postal_code,
      b.latitude,
      b.longitude,
      b.campus,
      b.category,
      b.starts_at,
      b.ends_at,
      coalesce(b.recurring,false),
      coalesce(b.weekdays,'{}'),
      b.food,
      b.access_info,
      b.serving_start_time,
      b.serving_end_time,
      b.serving_start_time_2,
      b.serving_end_time_2,
      b.recurrence_starts_on,
      b.recurrence_ends_on
    );

    update private.command_idempotency c
    set listing_id=result_id
    where c.user_id=auth.uid()
      and c.request_id=$4;

  else
    update public.bhandaras set
      title=b.title,
      description=b.description,
      organizer=b.organizer,
      venue=b.venue,
      address=b.address,
      locality=b.locality,
      city=b.city,
      state=b.state,
      postal_code=b.postal_code,
      latitude=b.latitude,
      longitude=b.longitude,
      campus=b.campus,
      category=b.category,
      starts_at=b.starts_at,
      ends_at=b.ends_at,
      recurring=b.recurring,
      weekdays=b.weekdays,
      food=b.food,
      access_info=b.access_info,
      serving_start_time=b.serving_start_time,
      serving_end_time=b.serving_end_time,
      serving_start_time_2=b.serving_start_time_2,
      serving_end_time_2=b.serving_end_time_2,
      recurrence_starts_on=b.recurrence_starts_on,
      recurrence_ends_on=b.recurrence_ends_on,
      version=version+1,
      updated_at=now()
    where id=listing_id
    returning id into result_id;
  end if;

  return result_id;
end $$;