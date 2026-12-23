import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b'
const db = new PGlite()
const as = async (uid, sql, role = 'authenticated') => {
  await db.exec(`set role ${role}; select set_config('test.uid','${uid ?? ''}',false);`)
  try { return await db.query(sql) } finally { await db.exec('reset role') }
}

test('permisos de la base de datos', async (t) => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${A}'),('${B}');`)
  const sql = fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8')
  await db.exec(sql)
  await db.exec(sql)

  await t.test('catálogo completo e igual al de la app', async () => {
    const cat = JSON.parse(fs.readFileSync(new URL('../src/catalog.json', import.meta.url)))
    const r = await as(A, 'select id from public.items order by position')
    assert.deepEqual(r.rows.map((x) => x.id), cat.map((x) => x[0]))
  })
  await t.test('cada uno ve solo lo suyo', async () => {
    await as(A, `insert into public.cards(item_id,obtained) values ('0001-bulbasaur',true)`)
    assert.equal((await as(A, 'select * from public.cards')).rows.length, 1)
    assert.equal((await as(B, 'select * from public.cards')).rows.length, 0)
  })
  await t.test('nadie toca lo de otro', async () => {
    assert.equal((await as(B, `update public.cards set notes='x'`)).affectedRows, 0)
    assert.equal((await as(B, 'delete from public.cards')).affectedRows, 0)
    await assert.rejects(as(B, `insert into public.cards(user_id,item_id) values ('${A}','0002-ivysaur')`), /row-level security/)
    await assert.rejects(as(A, `update public.cards set user_id='${B}'`), /row-level security/)
  })
  await t.test('sin sesión no hay acceso', async () => {
    await assert.rejects(as(null, 'select * from public.cards', 'anon'), /permission denied/)
    await assert.rejects(as(null, 'select public.delete_my_account()', 'anon'), /permission denied/)
  })
  await t.test('rechaza datos inválidos', async () => {
    await assert.rejects(as(A, `insert into public.cards(item_id) values ('inventado')`), /foreign key/)
    await assert.rejects(as(A, `update public.cards set notes=repeat('x',1001)`), /check constraint/)
    await assert.rejects(as(A, `insert into public.items values ('x',1)`), /permission denied/)
    await assert.rejects(as(A, `update public.cards set tcg_id='x', tcg_image='https://malicioso.example/x'`), /check constraint/)
    assert.equal((await as(A, `update public.cards set tcg_id='sv03.5-005', tcg_image='https://assets.tcgdex.net/es/sv/sv03.5/005'`)).affectedRows, 1)
  })
  await t.test('borrar cuenta borra solo la propia', async () => {
    await as(B, `insert into public.cards(item_id) values ('0001-bulbasaur')`)
    await as(A, 'select public.delete_my_account()')
    assert.deepEqual((await db.query('select id from auth.users')).rows, [{ id: B }])
    assert.equal((await db.query('select * from public.cards')).rows.length, 1)
  })
})
