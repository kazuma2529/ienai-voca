import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { contentSchemaSql, userSchemaSql } from '../src/data/sqlite/schema';

const run = promisify(execFile);

const contentSql = `
${contentSchemaSql}
insert into catalog_meta (id, active_version, published_at) values (1, 1, '2026-07-16T00:00:00Z');
with recursive sequence(value) as (values(1) union all select value + 1 from sequence where value < 100)
insert into genres (catalog_version, id, slug, name_ja, description_ja, recommendation_order)
select 1, printf('genre-%03d', value), printf('genre-%03d', value), printf('ジャンル%03d', value), '説明', value from sequence;
with recursive sequence(value) as (values(1) union all select value + 1 from sequence where value < 5000)
insert into words (catalog_version, id, english, japanese, primary_genre_id)
select 1, printf('word-%05d', value), printf('word %05d', value), printf('単語%05d', value), printf('genre-%03d', ((value - 1) % 100) + 1) from sequence;
with recursive sequence(value) as (values(1) union all select value + 1 from sequence where value < 5000)
insert into genre_words (catalog_version, genre_id, word_id, sort_order)
select 1, printf('genre-%03d', ((value - 1) % 100) + 1), printf('word-%05d', value), value from sequence
union all
select 1, printf('genre-%03d', (value % 100) + 1), printf('word-%05d', value), value + 5000 from sequence;
`;

async function main() {
  const directory = await mkdtemp(join(tmpdir(), 'ienai-voca-sql-'));
  const contentDatabase = join(directory, 'content.db');
  const userDatabase = join(directory, 'user.db');
  const contentScript = join(directory, 'content.sql');
  const contractScript = join(directory, 'contract.sql');
  const querySql = `
  ${userSchemaSql}
  attach database '${contentDatabase.replaceAll("'", "''")}' as content;
  with recursive sequence(value) as (values(1) union all select value + 1 from sequence where value < 100)
  insert into word_states (word_id, status, updated_at_utc)
  select printf('word-%05d', value), 'difficult', '2026-07-16T00:00:00Z' from sequence;
  with recursive sequence(value) as (values(1) union all select value + 1 from sequence where value < 10)
  insert into genre_progress (genre_id, completed, completed_at_utc, updated_at_utc)
  select printf('genre-%03d', value), 1, '2026-07-16T00:00:00Z', '2026-07-16T00:00:00Z' from sequence;

  select count(*) from content.genres where catalog_version = 1 and (name_ja like '%ジャンル%' or description_ja like '%ジャンル%');
  with ranked as (
    select w.id, row_number() over (
      partition by w.id order by case when g.id = w.primary_genre_id then 0 else 1 end, g.recommendation_order, g.id
    ) as rank
    from word_states ws
    join content.words w on w.id = ws.word_id and w.catalog_version = 1
    join content.genre_words gw on gw.word_id = w.id and gw.catalog_version = 1
    join content.genres g on g.id = gw.genre_id and g.catalog_version = 1
  )
  select count(*) from ranked where rank = 1;
  select sum(case when coalesce(p.completed, 0) = 1 then 1 else 0 end), count(*)
  from content.genres g left join genre_progress p on p.genre_id = g.id where g.catalog_version = 1;
  `;
  try {
    await writeFile(contentScript, contentSql);
    await writeFile(contractScript, querySql);
    await run('sqlite3', [contentDatabase, `.read ${contentScript}`]);
    const result = await run('sqlite3', [userDatabase, `.read ${contractScript}`]);
    const lines = result.stdout.trim().split('\n').filter((line) => line !== 'wal');
    if (lines.join('\n') !== '100\n100\n10|100') {
      throw new Error(`SQL contract mismatch:\n${result.stdout}`);
    }
    process.stdout.write('SQL contract: 100 genres, 5,000 words, 10,000 relations passed\n');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

void main();
