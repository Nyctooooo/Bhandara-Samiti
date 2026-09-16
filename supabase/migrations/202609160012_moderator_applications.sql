-- Forward-only moderator applications. Apply manually after reviewing the live schema.
create table public.moderator_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(full_name) between 2 and 120),
  email text not null check (length(email) between 3 and 254),
  city_area text not null check (length(city_area) between 2 and 160),
  about text not null check (length(about) between 20 and 2000),
  motivation text not null check (length(motivation) between 20 and 2000),
  management_help text not null check (length(management_help) between 20 and 2000),
  weekly_availability text not null check (weekly_availability in ('1-2','3-5','6-10','10+')),
  languages text not null check (length(languages) between 2 and 300),
  experience text not null default '' check (length(experience) <= 2000),
  additional_info text not null default '' check (length(additional_info) <= 2000),
  acknowledgement_version text not null default '2026-09-16',
  acknowledged_private_information boolean not null default true check (acknowledged_private_information),
  acknowledged_confidentiality boolean not null default true check (acknowledged_confidentiality),
  acknowledged_revocation boolean not null default true check (acknowledged_revocation),
  status text not null default 'NEW' check (status in ('NEW','UNDER_REVIEW','APPROVED','REJECTED')),
  owner_note text not null default '' check (length(owner_note) <= 4000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
create index moderator_applications_queue on public.moderator_applications(status, created_at desc);
create unique index one_pending_moderator_application on public.moderator_applications(lower(email))
where status in ('NEW','UNDER_REVIEW');
alter table public.moderator_applications enable row level security;
revoke all on public.moderator_applications from public, anon, authenticated;
grant select on public.moderator_applications to authenticated;
create policy owner_moderator_applications on public.moderator_applications
for select to authenticated using (private.is_admin());

create function public.submit_moderator_application(payload jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform private.assert_keys(payload, array['full_name','email','city_area','about','motivation','management_help','weekly_availability','languages','experience','additional_info','acknowledged_private_information','acknowledged_confidentiality','acknowledged_revocation','acknowledgement_version']);
  if jsonb_typeof(payload->'acknowledged_private_information') <> 'boolean' or jsonb_typeof(payload->'acknowledged_confidentiality') <> 'boolean' or jsonb_typeof(payload->'acknowledged_revocation') <> 'boolean' or (payload->>'acknowledged_private_information')::boolean is not true or (payload->>'acknowledged_confidentiality')::boolean is not true or (payload->>'acknowledged_revocation')::boolean is not true then raise exception 'Acknowledgements required' using errcode='22023'; end if;
  if exists(select 1 from public.moderator_applications where lower(email)=lower(payload->>'email') and status in ('NEW','UNDER_REVIEW')) then raise exception 'Application already pending' using errcode='23505'; end if;
  insert into public.moderator_applications(full_name,email,city_area,about,motivation,management_help,weekly_availability,languages,experience,additional_info,acknowledgement_version,acknowledged_private_information,acknowledged_confidentiality,acknowledged_revocation)
  values (btrim(payload->>'full_name'),lower(btrim(payload->>'email')),btrim(payload->>'city_area'),btrim(payload->>'about'),btrim(payload->>'motivation'),btrim(payload->>'management_help'),payload->>'weekly_availability',btrim(payload->>'languages'),btrim(coalesce(payload->>'experience','')),btrim(coalesce(payload->>'additional_info','')),payload->>'acknowledgement_version',(payload->>'acknowledged_private_information')::boolean,(payload->>'acknowledged_confidentiality')::boolean,(payload->>'acknowledged_revocation')::boolean);
end $$;

create function public.review_moderator_application(application_id uuid, new_status text, note text) returns void
language plpgsql security definer set search_path='' as $$
declare current_status text;
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
  if new_status not in ('NEW','UNDER_REVIEW','APPROVED','REJECTED') or length(note)>4000 then raise exception 'Invalid application decision'; end if;
  select status into current_status from public.moderator_applications where id=application_id for update;
  if not found then raise exception 'Application not found'; end if;
  update public.moderator_applications set status=new_status,owner_note=btrim(note),reviewed_at=case when new_status in ('APPROVED','REJECTED') then now() else reviewed_at end,reviewed_by=case when new_status in ('APPROVED','REJECTED') then auth.uid() else reviewed_by end where id=application_id;
  insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata) values(auth.uid(),'owner','MODERATOR_APPLICATION_'||new_status,'moderator_application',application_id,jsonb_build_object('previous_status',current_status,'status',new_status));
end $$;

revoke all on function public.submit_moderator_application(jsonb), public.review_moderator_application(uuid,text,text) from public, anon, authenticated;
grant execute on function public.submit_moderator_application(jsonb) to anon, authenticated;
grant execute on function public.review_moderator_application(uuid,text,text) to authenticated;