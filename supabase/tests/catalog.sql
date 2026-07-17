begin;
select plan(9);

select ok(to_regprocedure('public.get_published_catalog()') is not null, 'public catalog RPC exists');
select ok(to_regprocedure('public.publish_catalog(text)') is not null, 'service publish RPC exists');
select ok(not has_schema_privilege('anon', 'catalog_private', 'usage'), 'anon cannot use private schema');
select ok(not has_table_privilege('anon', 'catalog_private.genres', 'select'), 'anon cannot read draft genres');
select ok(not has_table_privilege('anon', 'catalog_private.genres', 'insert'), 'anon cannot write draft genres');
select ok(has_function_privilege('anon', 'public.get_published_catalog()', 'execute'), 'anon can execute published RPC');
select ok(not has_function_privilege('anon', 'public.publish_catalog(text)', 'execute'), 'anon cannot publish');

insert into catalog_private.genres
  (id, slug, name_ja, description_ja, image_path, image_sha256, recommendation_order, is_published)
values ('genre-test', 'test', 'テスト', 'テスト用', 'v1/test.png', repeat('a', 64), 1, true);
insert into catalog_private.words
  (id, english, japanese, audio_path, audio_sha256, primary_genre_id, is_published)
values ('word-test', 'test', 'テスト', 'v1/test.m4a', repeat('b', 64), 'genre-test', true);
insert into catalog_private.genre_words
  (genre_id, word_id, sort_order, is_published)
values ('genre-test', 'word-test', 1, true);

select set_config('request.jwt.claim.role', 'service_role', true);
select lives_ok($$select public.publish_catalog(null)$$, 'service role publishes atomically');
select is(
  (select snapshot->>'catalogVersion' from catalog_private.content_catalog where id = 'production'),
  '1',
  'published snapshot and version agree'
);

select * from finish();
rollback;
