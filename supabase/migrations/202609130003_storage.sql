-- Private, processed images only. No browser writes; uploads pass through bounded server decoding.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('bhandara-media','bhandara-media',false,5242880,array['image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- Intentionally no authenticated/anonymous storage policies. Service role only.
