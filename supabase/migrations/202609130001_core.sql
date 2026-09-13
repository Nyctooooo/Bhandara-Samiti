-- PostgreSQL 15+ / Supabase. No anonymous DML. Privileged transitions are atomic RPCs.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (length(display_name) between 1 and 100),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table private.admins (user_id uuid primary key references auth.users(id), active boolean not null default true);
create table public.contributors (
 id uuid primary key references auth.users(id),
 code text unique not null default ('BHS-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 status text not null default 'pending' check (status in ('pending','verified','suspended','revoked')),
 organization text not null check (length(organization) between 2 and 160),
 motivation text not null check (length(motivation) between 20 and 2000),
 phone text not null check (phone ~ '^\+?[0-9 -]{7,20}$'),
 feedback text not null default '' check(length(feedback)<=2000),
 verified_by uuid references auth.users(id), verified_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.bhandaras (
 id uuid primary key default gen_random_uuid(),
 contributor_id uuid not null references public.contributors(id),
 slug text unique not null default ('meal-' || gen_random_uuid()::text),
 title text not null check(length(title) between 5 and 120),
 description text not null check(length(description) between 20 and 4000),
 organizer text not null check(length(organizer) between 2 and 160),
 venue text not null check(length(venue) between 2 and 160),
 address text not null check(length(address) between 5 and 300),
 locality text not null check(length(locality) between 2 and 100),
 city text not null check(length(city) between 2 and 100),
 state text not null check(length(state) between 2 and 100),
 postal_code text not null check(postal_code ~ '^[0-9]{6}$'),
 latitude double precision not null check(latitude between -90 and 90),
 longitude double precision not null check(longitude between -180 and 180),
 campus text not null check(campus in ('nsut-main','nsut-east','nsut-west','dtu','igdtuw','iit-delhi','iiit-delhi','other')),
 category text not null check(category in ('bhandara','langar','community-meal')),
 starts_at timestamptz not null, ends_at timestamptz not null,
 recurring boolean not null default false,
 weekdays integer[] not null default '{}',
 food text not null check(length(food) between 2 and 500),
 access_info text not null default 'Free. Everyone is welcome.' check(length(access_info) between 2 and 1000),
 status text not null default 'draft' check(status in ('draft','pending','changes_requested','approved','rejected','cancelled','archived')),
 version integer not null default 1,
 feedback text not null default '' check(length(feedback)<=2000),
 approved_by uuid references auth.users(id), approved_at timestamptz,
 confirmed_at timestamptz, serving_ended_at timestamptz,
 replaces_id uuid references public.bhandaras(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(ends_at > starts_at), check(ends_at <= starts_at + interval '7 days'),
 check(weekdays <@ array[0,1,2,3,4,5,6] and cardinality(weekdays)<=7),
 check(not recurring or (cardinality(weekdays)>0 and ends_at <= starts_at + interval '24 hours'))
);
create unique index one_open_revision on public.bhandaras(replaces_id) where status in ('draft','pending','changes_requested');
create index bhandara_owner on public.bhandaras(contributor_id,created_at desc);
create index bhandara_public_filter on public.bhandaras(status,campus,starts_at);
create index bhandara_search on public.bhandaras using gin(to_tsvector('english',title || ' ' || venue || ' ' || locality || ' ' || city));
create table public.bhandara_images (
 id uuid primary key default gen_random_uuid(), bhandara_id uuid not null references public.bhandaras(id),
 object_path text not null unique check(length(object_path)<=200),
 alt text not null check(length(alt) between 1 and 200), created_at timestamptz not null default now()
);
create table public.reports (
 id uuid primary key default gen_random_uuid(), bhandara_id uuid not null references public.bhandaras(id),
 reporter_name text not null check(length(reporter_name) between 2 and 100),
 reporter_email text not null check(length(reporter_email)<=254),
 reason text not null check(reason in ('incorrect information','incorrect date/time','incorrect location','duplicate','event cancelled','fake listing','inappropriate content','other')),
 details text not null check(length(details) between 10 and 2000),
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now(), resolved_at timestamptz, resolved_by uuid references auth.users(id)
);
create table public.contact_messages (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 100),
 email text not null check(length(email)<=254), subject text not null check(length(subject) between 3 and 150),
 message text not null check(length(message) between 10 and 4000),
 status text not null default 'open' check(status in ('open','read','resolved','archived')),
 created_at timestamptz not null default now(), resolved_at timestamptz
);
create table public.moderation_actions (
 id uuid primary key default gen_random_uuid(), bhandara_id uuid not null references public.bhandaras(id),
 actor_id uuid not null references auth.users(id), decision text not null,
 feedback text not null check(length(feedback)<=2000), private_note text not null check(length(private_note)<=2000),
 created_at timestamptz not null default now()
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid, actor_role text not null,
 action text not null, resource_type text not null, resource_id uuid,
 metadata jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.alert_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 campus text not null check(campus in ('nsut-main','nsut-east','nsut-west','dtu','igdtuw','iit-delhi','iiit-delhi','other')),
 enabled boolean not null default true, updated_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 bhandara_id uuid references public.bhandaras(id), title text not null check(length(title)<=200),
 read_at timestamptz, created_at timestamptz not null default now()
);
create table private.push_subscriptions (
 user_id uuid not null references auth.users(id) on delete cascade, endpoint text primary key,
 subscription jsonb not null, created_at timestamptz not null default now()
);
create table private.push_jobs (
 id uuid primary key default gen_random_uuid(), notification_id uuid not null references public.notifications(id) on delete cascade,
 attempts integer not null default 0, available_at timestamptz not null default now(), delivered_at timestamptz,
 lease_until timestamptz, unique(notification_id)
);
create table private.rate_limits (key text primary key, window_start timestamptz not null, hits integer not null);
create table public.site_settings (id boolean primary key default true check(id), submissions_open boolean not null default true, updated_at timestamptz not null default now());
insert into public.site_settings default values;
create index reports_queue on public.reports(status,created_at desc);
create index messages_queue on public.contact_messages(status,created_at desc);
create index audit_recent on public.audit_logs(created_at desc);
create index notifications_owner on public.notifications(user_id,created_at desc);
create index moderation_listing on public.moderation_actions(bhandara_id,created_at desc);
create index images_listing on public.bhandara_images(bhandara_id);
create index preferences_campus on public.alert_preferences(campus) where enabled;

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select coalesce((auth.jwt()->>'aal')='aal2',false) and exists(select 1 from private.admins where user_id=auth.uid() and active)
$$;
create function private.is_contributor() returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.contributors where id=auth.uid() and status='verified')
$$;
create function public.my_access() returns jsonb language sql stable security definer set search_path = '' as $$
 select jsonb_build_object('admin',private.is_admin(),'adminEligible',exists(select 1 from private.admins where user_id=auth.uid() and active),'contributor',private.is_contributor())
$$;

-- Public view is an intentional, narrow definer projection. Base rows remain private.
create view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,
 starts_at,ends_at,recurring,weekdays,food,access_info,confirmed_at,serving_ended_at,updated_at
 from public.bhandaras where status='approved';
create view public.public_images with (security_barrier=true) as
 select i.id,i.bhandara_id,i.alt from public.bhandara_images i join public.bhandaras b on b.id=i.bhandara_id where b.status='approved';

do $$ declare t text; begin
 foreach t in array array['profiles','contributors','bhandaras','bhandara_images','reports','contact_messages','moderation_actions','audit_logs','alert_preferences','notifications','site_settings'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 end loop;
end $$;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid() or private.is_admin());
create policy own_contributor on public.contributors for select to authenticated using(id=auth.uid() or private.is_admin());
create policy own_listing on public.bhandaras for select to authenticated using(contributor_id=auth.uid() or private.is_admin());
create policy own_image on public.bhandara_images for select to authenticated using(exists(select 1 from public.bhandaras b where b.id=bhandara_id and (b.contributor_id=auth.uid() or private.is_admin())));
create policy admin_reports on public.reports for select to authenticated using(private.is_admin());
create policy admin_messages on public.contact_messages for select to authenticated using(private.is_admin());
create policy admin_moderation on public.moderation_actions for select to authenticated using(private.is_admin());
create policy admin_audit on public.audit_logs for select to authenticated using(private.is_admin());
create policy own_alerts on public.alert_preferences for select to authenticated using(user_id=auth.uid());
create policy own_notifications on public.notifications for select to authenticated using(user_id=auth.uid());
create policy admin_settings on public.site_settings for select to authenticated using(private.is_admin());
grant select on public.public_bhandaras,public.public_images to anon,authenticated;

create function private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),case when private.is_admin() then 'admin' when auth.uid() is null then 'system' else 'member' end,
 TG_OP,TG_TABLE_NAME,case when TG_TABLE_NAME='site_settings' then null else (to_jsonb(new)->>'id')::uuid end,
 jsonb_strip_nulls(jsonb_build_object('status',to_jsonb(new)->>'status','previous_status',case when TG_OP='UPDATE' then to_jsonb(old)->>'status' end)));
 return new;
 end $$;
do $$ declare t text; begin
 foreach t in array array['contributors','bhandaras','reports','contact_messages','moderation_actions','site_settings'] loop
 execute format('create trigger audit_write after insert or update on public.%I for each row execute function private.audit_change()',t);
 end loop;
end $$;
create function private.assert_keys(payload jsonb, keys text[]) returns void language plpgsql set search_path='' as $$
 begin if jsonb_typeof(payload)<>'object' or exists(select 1 from jsonb_object_keys(payload) k where not k=any(keys)) then raise exception 'Unexpected fields' using errcode='22023'; end if; end $$;

create function public.save_profile(display_name text) returns void language plpgsql security definer set search_path='' as $$
 begin if auth.uid() is null then raise insufficient_privilege; end if;
 insert into public.profiles(id,display_name) values(auth.uid(),display_name)
 on conflict(id) do update set display_name=excluded.display_name,updated_at=now(); end $$;
create function public.apply_contributor(payload jsonb) returns void language plpgsql security definer set search_path='' as $$
 begin if auth.uid() is null then raise insufficient_privilege; end if;
 perform private.assert_keys(payload,array['organization','motivation','phone']);
 insert into public.contributors(id,organization,motivation,phone) values(auth.uid(),payload->>'organization',payload->>'motivation',payload->>'phone'); end $$;

create function public.save_bhandara(payload jsonb, listing_id uuid default null, expected_version integer default null) returns uuid language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras; result_id uuid;
 begin
 if not private.is_contributor() then raise insufficient_privilege; end if;
 if not (select submissions_open from public.site_settings where id) then raise exception 'Submissions are temporarily paused'; end if;
 perform private.assert_keys(payload,array['title','description','organizer','venue','address','locality','city','state','postal_code','latitude','longitude','campus','category','starts_at','ends_at','recurring','weekdays','food','access_info']);
 if listing_id is not null then
 select * into b from public.bhandaras where id=listing_id and contributor_id=auth.uid() for update;
 if not found then raise insufficient_privilege; end if;
 if b.status not in ('draft','changes_requested') or b.version is distinct from expected_version then raise exception 'Listing changed. Refresh before editing.' using errcode='40001'; end if;
 end if;
 b := jsonb_populate_record(b,payload);
 if listing_id is null then
 insert into public.bhandaras(contributor_id,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,starts_at,ends_at,recurring,weekdays,food,access_info)
 values(auth.uid(),b.title,b.description,b.organizer,b.venue,b.address,b.locality,b.city,b.state,b.postal_code,b.latitude,b.longitude,b.campus,b.category,b.starts_at,b.ends_at,coalesce(b.recurring,false),coalesce(b.weekdays,'{}'),b.food,b.access_info) returning id into result_id;
 else
 update public.bhandaras set title=b.title,description=b.description,organizer=b.organizer,venue=b.venue,address=b.address,locality=b.locality,city=b.city,state=b.state,postal_code=b.postal_code,latitude=b.latitude,longitude=b.longitude,campus=b.campus,category=b.category,starts_at=b.starts_at,ends_at=b.ends_at,recurring=b.recurring,weekdays=b.weekdays,food=b.food,access_info=b.access_info,version=version+1,updated_at=now() where id=listing_id returning id into result_id;
 end if;
 return result_id;
 end $$;

create function public.submit_bhandara(listing_id uuid, expected_version integer) returns void language plpgsql security definer set search_path='' as $$
 begin
 if not private.is_contributor() then raise insufficient_privilege; end if;
 if not (select submissions_open from public.site_settings where id) then raise exception 'Submissions are temporarily paused'; end if;
 update public.bhandaras set status='pending',version=version+1,updated_at=now() where id=listing_id and contributor_id=auth.uid() and status in ('draft','changes_requested') and version=expected_version and (recurring or ends_at>now());
 if not found then raise exception 'Listing unavailable, expired, or changed' using errcode='40001'; end if; end $$;

create function public.revise_bhandara(listing_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras; new_id uuid;
 begin
 if not private.is_contributor() then raise insufficient_privilege; end if;
 select * into b from public.bhandaras where id=listing_id and contributor_id=auth.uid() and status in ('approved','rejected') for update;
 if not found then raise insufficient_privilege; end if;
 select id into new_id from public.bhandaras where replaces_id=listing_id and status in ('draft','pending','changes_requested');
 if new_id is not null then return new_id; end if;
 b.id=gen_random_uuid(); b.slug='meal-'||b.id::text; b.status='draft'; b.version=1; b.replaces_id=listing_id; b.feedback=''; b.approved_at=null; b.approved_by=null; b.confirmed_at=null; b.serving_ended_at=null; b.created_at=now(); b.updated_at=now();
 insert into public.bhandaras select b.*; return b.id; end $$;

create function private.notify_listing(b public.bhandaras) returns void language plpgsql security definer set search_path='' as $$
 begin
 with inserted as (
 insert into public.notifications(user_id,bhandara_id,title)
 select user_id,b.id,'Nearby: '||b.title from public.alert_preferences where enabled and campus=b.campus returning id)
 insert into private.push_jobs(notification_id) select id from inserted;
 end $$;

create function public.moderate_bhandara(listing_id uuid, expected_version integer, decision text, feedback text, private_note text) returns void language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras;
 begin
 if not private.is_admin() then raise insufficient_privilege; end if;
 if decision not in ('approved','rejected','changes_requested','archived','cancelled') or length(feedback)>2000 or length(private_note)>2000 then raise exception 'Invalid decision'; end if;
 if decision in ('rejected','changes_requested') and length(trim(feedback))<10 then raise exception 'Explain the decision'; end if;
 select * into b from public.bhandaras where id=listing_id for update;
 if not found or b.version is distinct from expected_version or (decision in ('approved','rejected','changes_requested') and b.status<>'pending') or (decision in ('archived','cancelled') and b.status<>'approved') then raise exception 'Listing changed. Refresh the queue.' using errcode='40001'; end if;
 if decision='approved' and (not exists(select 1 from public.contributors where id=b.contributor_id and status='verified') or (not b.recurring and b.ends_at<now())) then raise exception 'Contributor not verified or event expired'; end if;
 if decision='approved' and b.replaces_id is not null then update public.bhandaras set status='archived',version=version+1,updated_at=now() where id=b.replaces_id and status='approved'; end if;
 update public.bhandaras set status=decision,feedback=moderate_bhandara.feedback,version=version+1,approved_by=case when decision='approved' then auth.uid() else approved_by end,approved_at=case when decision='approved' then now() else approved_at end,updated_at=now() where id=listing_id;
 insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values(listing_id,auth.uid(),decision,feedback,private_note);
 insert into public.notifications(user_id,bhandara_id,title) values(b.contributor_id,b.id,'Your listing: '||replace(decision,'_',' '));
 if decision='approved' then perform private.notify_listing(b); end if;
 end $$;

create function public.set_contributor_status(contributor_id uuid, new_status text, feedback text) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.is_admin() then raise insufficient_privilege; end if;
 if new_status not in ('verified','suspended','revoked') or length(trim(feedback))<10 or length(feedback)>2000 then raise exception 'Status and explanation required'; end if;
 update public.contributors set status=new_status,feedback=set_contributor_status.feedback,verified_by=auth.uid(),verified_at=case when new_status='verified' then now() else verified_at end,updated_at=now() where id=contributor_id;
 if not found then raise exception 'Contributor not found'; end if;
 if new_status in ('suspended','revoked') then update public.bhandaras set status='archived',version=version+1,updated_at=now() where public.bhandaras.contributor_id=set_contributor_status.contributor_id and status='approved'; end if;
 insert into public.notifications(user_id,title) values(contributor_id,'Contributor status: '||new_status); end $$;

create function public.confirm_serving(listing_id uuid, ended boolean) returns void language plpgsql security definer set search_path='' as $$
 declare b public.bhandaras;
 begin
 select * into b from public.bhandaras where id=listing_id and status='approved' for update;
 if not found or not (private.is_admin() or (b.contributor_id=auth.uid() and private.is_contributor())) then raise insufficient_privilege; end if;
 if not ended and b.confirmed_at>now()-interval '15 minutes' then raise exception 'Already confirmed recently'; end if;
 update public.bhandaras set confirmed_at=case when not ended then now() else confirmed_at end,serving_ended_at=case when ended then now() else null end,version=version+1,updated_at=now() where id=listing_id;
 if not ended then perform private.notify_listing(b); end if;
 end $$;

create function public.set_alerts(area text, enabled boolean) returns void language plpgsql security definer set search_path='' as $$
 begin if auth.uid() is null then raise insufficient_privilege; end if;
 insert into public.alert_preferences(user_id,campus,enabled) values(auth.uid(),area,enabled) on conflict(user_id) do update set campus=excluded.campus,enabled=excluded.enabled,updated_at=now(); end $$;
create function public.read_notifications() returns void language plpgsql security definer set search_path='' as $$
 begin if auth.uid() is null then raise insufficient_privilege; end if; update public.notifications set read_at=now() where user_id=auth.uid() and read_at is null; end $$;
create function public.manage_inbox(kind text, item_id uuid, new_status text) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.is_admin() then raise insufficient_privilege; end if;
 if kind='reports' and new_status in ('open','reviewing','resolved','dismissed') then update public.reports set status=new_status,resolved_at=case when new_status in ('resolved','dismissed') then now() end,resolved_by=auth.uid() where id=item_id;
 elsif kind='messages' and new_status in ('open','read','resolved','archived') then update public.contact_messages set status=new_status,resolved_at=case when new_status in ('resolved','archived') then now() end where id=item_id;
 else raise exception 'Invalid status'; end if;
 if not found then raise exception 'Item not found'; end if; end $$;
create function public.set_submissions(enabled boolean) returns void language plpgsql security definer set search_path='' as $$
 begin if not private.is_admin() then raise insufficient_privilege; end if; update public.site_settings set submissions_open=enabled,updated_at=now() where id; end $$;

-- Edge/server-only functions. Service credentials never enter the client bundle.
create function public.consume_rate_limit(key text, maximum integer, seconds integer) returns boolean language plpgsql security definer set search_path='' as $$
 declare n integer;
 begin
 insert into private.rate_limits as r values(key,now(),1) on conflict on constraint rate_limits_pkey do update set
 hits=case when r.window_start<now()-make_interval(secs=>seconds) then 1 else r.hits+1 end,
 window_start=case when r.window_start<now()-make_interval(secs=>seconds) then now() else r.window_start end returning hits into n;
 return n<=maximum; end $$;
create function public.accept_public_message(kind text,payload jsonb) returns void language plpgsql security definer set search_path='' as $$
 begin
 if kind='contact' then
 perform private.assert_keys(payload,array['name','email','subject','message']);
 insert into public.contact_messages(name,email,subject,message) values(payload->>'name',payload->>'email',payload->>'subject',payload->>'message');
 elsif kind='report' then
 perform private.assert_keys(payload,array['bhandara_id','reporter_name','reporter_email','reason','details']);
 if not exists(select 1 from public.bhandaras where id=(payload->>'bhandara_id')::uuid and status='approved') then raise exception 'Listing not available'; end if;
 insert into public.reports(bhandara_id,reporter_name,reporter_email,reason,details) values((payload->>'bhandara_id')::uuid,payload->>'reporter_name',payload->>'reporter_email',payload->>'reason',payload->>'details');
 else raise exception 'Invalid kind'; end if; end $$;

revoke all on all functions in schema public from public,anon,authenticated;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_admin(),private.is_contributor() to authenticated;
grant execute on function public.my_access(),public.save_profile(text),public.apply_contributor(jsonb),public.save_bhandara(jsonb,uuid,integer),public.submit_bhandara(uuid,integer),public.revise_bhandara(uuid),public.moderate_bhandara(uuid,integer,text,text,text),public.set_contributor_status(uuid,text,text),public.confirm_serving(uuid,boolean),public.set_alerts(text,boolean),public.read_notifications(),public.manage_inbox(text,uuid,text),public.set_submissions(boolean) to authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer),public.accept_public_message(text,jsonb) to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public revoke execute on functions from public;
