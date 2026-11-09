-- One-tap approval for a contributor application.
--
-- An applicant currently waits for an owner to open the console, find them, and
-- type a decision. This lets the owner approve from a link — the same design as
-- the serving-confirmation links: single use, expiring, bound to one row, and
-- every effect mirrors public.set_contributor_status.

create table if not exists private.approval_links (
  token uuid primary key default gen_random_uuid(),
  contributor_id uuid not null references public.contributors(id) on delete cascade,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);

alter table private.approval_links enable row level security;
revoke all on private.approval_links from anon, authenticated;

create index if not exists approval_links_contributor_idx
  on private.approval_links (contributor_id, used_at);

-- Only an owner can mint one, and only for an application that is still pending.
create or replace function public.mint_approval_link(p_contributor_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare minted uuid;
begin
  if not private.is_admin() then
    raise insufficient_privilege;
  end if;
  if not exists (
    select 1 from public.contributors
     where id = p_contributor_id and status = 'pending'
  ) then
    raise exception 'Only a pending application can be approved';
  end if;
  select l.token into minted
    from private.approval_links l
   where l.contributor_id = p_contributor_id
     and l.used_at is null
     and l.expires_at > now()
   order by l.created_at desc
   limit 1;
  if minted is not null then
    return minted;
  end if;
  insert into private.approval_links (contributor_id, created_by, expires_at)
  values (p_contributor_id, auth.uid(), now() + interval '14 days')
  returning token into minted;
  return minted;
end $$;

-- What the public page may show: the organisation name and the state, nothing
-- personal, no phone number and no motivation text.
create or replace function public.approval_target(link_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare link private.approval_links; applicant public.contributors;
begin
  select * into link from private.approval_links where token = link_token;
  if not found then
    return jsonb_build_object('state', 'unknown');
  end if;
  if link.used_at is not null then
    return jsonb_build_object('state', 'used');
  end if;
  if link.expires_at < now() then
    return jsonb_build_object('state', 'expired');
  end if;
  select * into applicant from public.contributors where id = link.contributor_id;
  if not found then
    return jsonb_build_object('state', 'closed');
  end if;
  if applicant.status <> 'pending' then
    return jsonb_build_object('state', 'used', 'decision', applicant.status);
  end if;
  return jsonb_build_object(
    'state', 'open',
    'organization', applicant.organization,
    'created_at', applicant.created_at
  );
end $$;

create or replace function public.approve_contributor_via_link(link_token uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare link private.approval_links; applicant public.contributors;
begin
  select * into link from private.approval_links where token = link_token for update;
  if not found then
    raise exception 'Unknown approval link';
  end if;
  if link.used_at is not null then
    raise exception 'This application was already handled';
  end if;
  if link.expires_at < now() then
    raise exception 'This approval link has expired';
  end if;

  select * into applicant from public.contributors where id = link.contributor_id for update;
  if not found then
    raise exception 'Application not found';
  end if;
  if applicant.status <> 'pending' then
    raise exception 'This application is no longer pending';
  end if;

  update public.contributors
     set status = 'verified',
         feedback = 'Approved from a one-tap link.',
         verified_by = link.created_by,
         verified_at = now(),
         updated_at = now()
   where id = applicant.id;

  update private.approval_links set used_at = now() where token = link_token;

  insert into public.notifications (user_id, title)
  values (applicant.id, 'Contributor status: verified');

  return applicant.organization;
end $$;

grant execute on function public.mint_approval_link(uuid) to authenticated;
grant execute on function public.approval_target(uuid) to anon, authenticated;
grant execute on function public.approve_contributor_via_link(uuid) to anon, authenticated;
