-- Private evidence is deliberately separate from public listing photographs.
create table public.submission_evidence (
 id uuid primary key default gen_random_uuid(),
 bhandara_id uuid not null references public.bhandaras(id),
 object_path text unique,
 state text not null default 'uploading' check(state in ('uploading','available','deleting','deleted')),
 fingerprint text check(fingerprint ~ '^[0-9a-f]{64}$'),
 capture_latitude double precision check(capture_latitude between -90 and 90),
 capture_longitude double precision check(capture_longitude between -180 and 180),
 accuracy_meters double precision check(accuracy_meters between 0 and 100000),
 captured_at timestamptz,
 distance_meters double precision,
 duplicate boolean not null default false,
 risk_level text not null default 'review' check(risk_level in ('low','review','high')),
 signals jsonb not null default '[]',
 image_check text not null default 'not_configured',
 created_at timestamptz not null default now(),
 checked_at timestamptz,
 deleted_at timestamptz,
 check ((capture_latitude is null and capture_longitude is null and accuracy_meters is null and captured_at is null)
 or (capture_latitude is not null and capture_longitude is not null and accuracy_meters is not null and captured_at is not null))
);
create index evidence_listing on public.submission_evidence(bhandara_id);
create index evidence_fingerprint on public.submission_evidence(fingerprint) where fingerprint is not null;
alter table public.submission_evidence enable row level security;
revoke all on public.submission_evidence from public,anon,authenticated;
grant select on public.submission_evidence to authenticated;
create policy evidence_read on public.submission_evidence for select to authenticated using(
 private.can_moderate() or exists(select 1 from public.bhandaras b where b.id=bhandara_id and b.contributor_id=auth.uid())
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('bhandara-evidence','bhandara-evidence',false,5242880,array['image/webp']);

alter table public.contributors add column trust text not null default 'NEW' check(trust in ('NEW','TRUSTED','NEEDS_REVIEW','SUSPENDED')),
 add column trust_reason text not null default 'No trust review yet';
create function public.set_contributor_trust(target uuid, trust_state text, reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.can_moderate() or exists(select 1 from private.admins where user_id=target) then raise insufficient_privilege; end if;
 if trust_state not in ('NEW','TRUSTED','NEEDS_REVIEW','SUSPENDED') or length(btrim(reason)) not between 10 and 2000 then raise exception 'State and reason required'; end if;
 update public.contributors set trust=trust_state,trust_reason=btrim(reason) where id=target;
 if not found then raise exception 'Contributor missing'; end if;
 insert into public.audit_logs(actor_id,actor_role,action,resource_type,resource_id,metadata)
 values(auth.uid(),(select role from private.admins where user_id=auth.uid()),'TRUST_REVIEW','contributors',target,jsonb_build_object('trust',trust_state,'reason',btrim(reason)));
end $$;
revoke all on function public.set_contributor_trust(uuid,text,text) from public,anon;
grant execute on function public.set_contributor_trust(uuid,text,text) to authenticated;

alter table public.bhandaras add column reference_url text,
 add column verification_expires_at timestamptz,
 add column reconfirmed_at timestamptz,
 add column corroboration text not null default 'not_checked' check(corroboration in ('not_checked','strong','partial','weak','conflicting')),
 add column verification_note text not null default '';
update public.bhandaras set verification_expires_at=now()+interval '90 days' where recurring and status='approved';
-- Existing weekday arrays and typed timestamps already normalize recurring sessions.
-- Keep the public view's explicit projection. No private fields are added.
create or replace view public.public_bhandaras with (security_barrier=true) as
 select id,slug,title,description,organizer,venue,address,locality,city,state,postal_code,latitude,longitude,campus,category,
 starts_at,ends_at,recurring,weekdays,food,access_info,confirmed_at,serving_ended_at,updated_at
 from public.bhandaras where status='approved' and (not recurring or verification_expires_at>now());

create function public.set_listing_reference(listing_id uuid, reference text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_contributor() or length(reference)>2000 or (reference<>'' and reference !~ '^https://[^[:space:]]+$') then raise insufficient_privilege; end if;
 update public.bhandaras set reference_url=nullif(reference,''),version=version+1 where id=listing_id and contributor_id=auth.uid() and status in ('draft','changes_requested');
 if not found then raise insufficient_privilege; end if;
end $$;
create function public.review_verification(listing_id uuid, result text, reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.can_moderate() then raise insufficient_privilege; end if;
 if result not in ('not_checked','strong','partial','weak','conflicting') or length(btrim(reason)) not between 10 and 2000 then raise exception 'Review and reason required'; end if;
 update public.bhandaras set corroboration=result,verification_note=reason where id=listing_id and recurring;
 if not found then raise exception 'Recurring listing required'; end if;
 insert into public.moderation_actions(bhandara_id,actor_id,decision,feedback,private_note) values(listing_id,auth.uid(),'verification','',result||': '||reason);
end $$;
create function public.reconfirm_regular(listing_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_contributor() then raise insufficient_privilege; end if;
 update public.bhandaras set reconfirmed_at=now(),verification_expires_at=now()+interval '90 days',updated_at=now()
 where id=listing_id and contributor_id=auth.uid() and recurring and status='approved' and verification_expires_at<now()+interval '14 days';
 if not found then raise exception 'Reconfirmation not due'; end if;
end $$;
revoke all on function public.set_listing_reference(uuid,text),public.review_verification(uuid,text,text),public.reconfirm_regular(uuid) from public,anon;
grant execute on function public.set_listing_reference(uuid,text),public.review_verification(uuid,text,text),public.reconfirm_regular(uuid) to authenticated;

-- Reserve an object before upload so interrupted uploads are also cleaned up.
create function public.reserve_evidence(actor uuid, listing_id uuid, evidence_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare path text;
begin
 perform 1 from public.bhandaras b join public.contributors c on c.id=b.contributor_id
 where b.id=listing_id and b.contributor_id=actor and b.status in ('draft','changes_requested') and c.status='verified' for update of b;
 if not found then raise insufficient_privilege; end if;
 if (select count(*) from public.submission_evidence where bhandara_id=listing_id and state<>'deleted')>=3 then raise exception 'Three evidence photos maximum'; end if;
 path=actor::text||'/'||listing_id::text||'/'||evidence_id::text||'.webp';
 insert into public.submission_evidence(id,bhandara_id,object_path) values(evidence_id,listing_id,path);
 return path;
end $$;
create function public.complete_evidence(evidence_id uuid, hash text, capture jsonb, checks jsonb) returns void language plpgsql security definer set search_path='' as $$
declare e public.submission_evidence; b public.bhandaras; lat double precision; lng double precision; acc double precision; stamp timestamptz; dist double precision; reused boolean;
begin
 select * into e from public.submission_evidence where id=evidence_id;
 select * into b from public.bhandaras where id=e.bhandara_id for update;
 if not found or b.status not in ('draft','changes_requested') then raise exception 'Draft changed'; end if;
 if capture is not null then
	if jsonb_typeof(capture)<>'object' or exists(select 1 from jsonb_object_keys(capture) k where k not in ('latitude','longitude','accuracy','timestamp'))
		or capture->>'latitude' is null or capture->>'longitude' is null or capture->>'accuracy' is null or capture->>'timestamp' is null then
		raise exception 'Invalid capture data';
	end if;
 lat=(capture->>'latitude')::double precision; lng=(capture->>'longitude')::double precision; acc=(capture->>'accuracy')::double precision; stamp=(capture->>'timestamp')::timestamptz;
	if lat<>lat or lng<>lng or acc<>acc or lat not between -90 and 90 or lng not between -180 and 180 or acc not between 0 and 100000 then
		raise exception 'Invalid capture data';
	end if;
 if stamp>now()+interval '5 minutes' or stamp<now()-interval '24 hours' then raise exception 'Capture timestamp out of range'; end if;
 dist=6371000*2*asin(sqrt(least(1.0,power(sin(radians(lat-b.latitude)/2),2)+cos(radians(lat))*cos(radians(b.latitude))*power(sin(radians(lng-b.longitude)/2),2))));
 end if;
 reused=exists(select 1 from public.submission_evidence where fingerprint=hash and bhandara_id<>e.bhandara_id);
 update public.submission_evidence set state='available',fingerprint=hash,capture_latitude=lat,capture_longitude=lng,accuracy_meters=acc,captured_at=stamp,distance_meters=dist,duplicate=reused,
 risk_level=case when reused or (dist>5000 and acc<=100) then 'high' else 'review' end, signals=checks,checked_at=now()
 where id=evidence_id and state='uploading';
 if not found then raise exception 'Upload expired'; end if;
end $$;

create function public.claim_evidence_cleanup() returns table(id uuid,object_path text) language plpgsql security definer set search_path='' as $$
begin
 update public.bhandaras set status='archived',version=version+1,updated_at=now() where not recurring and ends_at<=now() and status in ('approved','pending');
 return query with due as (
 select e.id from public.submission_evidence e join public.bhandaras b on b.id=e.bhandara_id
 where e.state='deleting' or (e.state<>'deleted' and (
 (e.state='uploading' and e.created_at<now()-interval '1 hour') or
 b.status in ('rejected','cancelled','archived') or (not b.recurring and b.ends_at<=now()) or
 (b.recurring and b.status='approved')))
 order by e.created_at limit 50 for update of e skip locked
 ) update public.submission_evidence e set state='deleting',capture_latitude=null,capture_longitude=null,accuracy_meters=null,captured_at=null,distance_meters=null
 from due where e.id=due.id returning e.id,e.object_path;
end $$;
create function public.finish_evidence_cleanup(evidence_id uuid) returns void language sql security definer set search_path='' as $$
 update public.submission_evidence set state='deleted',object_path=null,deleted_at=now() where id=evidence_id and state='deleting';
$$;
revoke all on function public.reserve_evidence(uuid,uuid,uuid),public.complete_evidence(uuid,text,jsonb,jsonb),public.claim_evidence_cleanup(),public.finish_evidence_cleanup(uuid) from public,anon,authenticated;
grant execute on function public.reserve_evidence(uuid,uuid,uuid),public.complete_evidence(uuid,text,jsonb,jsonb),public.claim_evidence_cleanup(),public.finish_evidence_cleanup(uuid) to service_role;

create function private.verification_lifecycle() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='approved' and old.status<>'approved' and new.recurring then
 new.verification_expires_at=now()+interval '90 days';
 end if;
 return new;
end $$;
create trigger verification_lifecycle before update on public.bhandaras for each row execute function private.verification_lifecycle();
