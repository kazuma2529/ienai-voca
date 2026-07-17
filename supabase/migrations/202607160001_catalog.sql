create schema if not exists catalog_private;
revoke all on schema catalog_private from public, anon, authenticated;

create table catalog_private.content_catalog (
  id text primary key check (id = 'production'),
  version bigint not null default 0 check (version >= 0),
  published_at timestamptz,
  min_app_version text,
  snapshot jsonb
);

insert into catalog_private.content_catalog (id, version)
values ('production', 0)
on conflict (id) do nothing;

create table catalog_private.genres (
  id text primary key,
  slug text not null unique,
  name_ja text not null,
  description_ja text not null,
  image_path text,
  image_sha256 text,
  recommendation_order integer not null check (recommendation_order >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((image_path is null) = (image_sha256 is null)),
  check (image_sha256 is null or image_sha256 ~ '^[0-9a-fA-F]{64}$')
);

create table catalog_private.words (
  id text primary key,
  english text not null,
  japanese text not null,
  audio_path text,
  audio_sha256 text,
  primary_genre_id text references catalog_private.genres(id),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((audio_path is null) = (audio_sha256 is null)),
  check (audio_sha256 is null or audio_sha256 ~ '^[0-9a-fA-F]{64}$')
);

create table catalog_private.genre_words (
  genre_id text not null references catalog_private.genres(id),
  word_id text not null references catalog_private.words(id),
  sort_order integer not null check (sort_order >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (genre_id, word_id)
);

alter table catalog_private.content_catalog enable row level security;
alter table catalog_private.genres enable row level security;
alter table catalog_private.words enable row level security;
alter table catalog_private.genre_words enable row level security;
revoke all on all tables in schema catalog_private from public, anon, authenticated;

create or replace function public.get_published_catalog()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select c.snapshot
  from catalog_private.content_catalog as c
  where c.id = 'production' and c.version > 0 and c.snapshot is not null;
$$;

revoke all on function public.get_published_catalog() from public;
grant execute on function public.get_published_catalog() to anon, authenticated, service_role;

create or replace function public.publish_catalog(p_min_app_version text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_version bigint;
  v_published_at timestamptz := clock_timestamp();
  v_snapshot jsonb;
begin
  if auth.role() <> 'service_role' then
    raise exception 'service_role required' using errcode = '42501';
  end if;

  if exists (
    select 1 from catalog_private.genre_words gw
    left join catalog_private.genres g on g.id = gw.genre_id and g.is_published
    left join catalog_private.words w on w.id = gw.word_id and w.is_published
    where gw.is_published and (g.id is null or w.id is null)
  ) then
    raise exception 'published relation references unpublished content';
  end if;

  if exists (
    select 1 from catalog_private.words w
    left join catalog_private.genres g on g.id = w.primary_genre_id and g.is_published
    where w.is_published and w.primary_genre_id is not null and g.id is null
  ) then
    raise exception 'primary genre is not published';
  end if;

  if exists (
    select 1 from catalog_private.genres g
    where g.is_published and (g.image_path is null or g.image_sha256 is null)
  ) then
    raise exception 'published genre asset is missing';
  end if;

  if exists (
    select 1 from catalog_private.words w
    where w.is_published and (w.audio_path is null or w.audio_sha256 is null)
  ) then
    raise exception 'published word asset is missing';
  end if;

  select c.version + 1 into next_version
  from catalog_private.content_catalog c
  where c.id = 'production'
  for update;

  v_snapshot := jsonb_build_object(
    'catalogVersion', next_version,
    'publishedAt', v_published_at,
    'minAppVersion', p_min_app_version,
    'genres', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'slug', g.slug, 'nameJa', g.name_ja,
        'descriptionJa', g.description_ja, 'imageUri', null,
        'recommendationOrder', g.recommendation_order
      ) order by g.recommendation_order, g.id)
      from catalog_private.genres g where g.is_published
    ), '[]'::jsonb),
    'words', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', w.id, 'english', w.english, 'japanese', w.japanese,
        'audioUri', null, 'primaryGenreId', w.primary_genre_id
      ) order by w.id)
      from catalog_private.words w where w.is_published
    ), '[]'::jsonb),
    'genreWords', coalesce((
      select jsonb_agg(jsonb_build_object(
        'genreId', gw.genre_id, 'wordId', gw.word_id, 'sortOrder', gw.sort_order
      ) order by gw.genre_id, gw.sort_order, gw.word_id)
      from catalog_private.genre_words gw where gw.is_published
    ), '[]'::jsonb),
    'assets', coalesce((
      select jsonb_agg(asset order by asset->>'kind', asset->>'ownerId')
      from (
        select jsonb_build_object(
          'kind', 'genre-image', 'ownerId', g.id, 'bucket', 'genre-images',
          'path', g.image_path, 'sha256', lower(g.image_sha256)
        ) as asset
        from catalog_private.genres g
        where g.is_published and g.image_path is not null
        union all
        select jsonb_build_object(
          'kind', 'word-audio', 'ownerId', w.id, 'bucket', 'word-audio',
          'path', w.audio_path, 'sha256', lower(w.audio_sha256)
        ) as asset
        from catalog_private.words w
        where w.is_published and w.audio_path is not null
      ) as published_assets
    ), '[]'::jsonb)
  );

  update catalog_private.content_catalog
  set version = next_version,
      published_at = v_published_at,
      min_app_version = p_min_app_version,
      snapshot = v_snapshot
  where id = 'production';

  return next_version;
end;
$$;

revoke all on function public.publish_catalog(text) from public, anon, authenticated;
grant execute on function public.publish_catalog(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('genre-images', 'genre-images', true, 5242880, array['image/png', 'image/webp', 'image/jpeg']),
  ('word-audio', 'word-audio', true, 10485760, array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/x-m4a'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
