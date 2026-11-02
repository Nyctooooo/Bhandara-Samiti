-- Shareable listing slugs.
--
-- New listings used to get "meal-<uuid>" URLs, which are unreadable when
-- pasted into a chat. This makes new listings get a readable slug such as
-- "atal-canteen-trilokpuri-8f140d": a slugified title, an optional locality,
-- and six characters of the row id so the unique constraint always holds.
--
-- Existing rows are deliberately NOT rewritten here: changing a published URL
-- breaks every link already shared, so that backfill is opt-in (see the end of
-- this file).

create or replace function private.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(
      left(trim(both '-' from regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g')), 48),
      ''
    ),
    'meal'
  );
$$;

create or replace function private.readable_slug(
  listing_title text,
  listing_locality text,
  listing_id uuid
)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from concat_ws('-',
    nullif(private.slugify(listing_title), 'meal'),
    nullif(private.slugify(listing_locality), 'meal'),
    left(replace(listing_id::text, '-', ''), 6)
  ));
$$;

-- Security definer so the helper can be called from the insert path without
-- granting the caller access to the private schema.
create or replace function private.set_readable_listing_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.slug is null or new.slug = '' or new.slug ~ '^meal-' then
    new.slug := private.readable_slug(new.title, new.locality, new.id);
  end if;
  return new;
end;
$$;

revoke all on function private.set_readable_listing_slug() from public;
revoke all on function private.readable_slug(text, text, uuid) from public;
revoke all on function private.slugify(text) from public;

drop trigger if exists bhandaras_readable_slug on public.bhandaras;
create trigger bhandaras_readable_slug
  before insert on public.bhandaras
  for each row
  execute function private.set_readable_listing_slug();

-- Optional backfill for existing rows. Run it only when you accept that
-- previously shared /bhandaras/meal-<uuid> links will stop resolving:
--
--   update public.bhandaras
--      set slug = private.readable_slug(title, locality, id)
--    where slug ~ '^meal-';
--
-- Two browser tests reference specific legacy URLs, so update those first:
--   npx playwright test tests/e2e/public.spec.ts --project=chromium
