import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', C = '00000000-0000-0000-0000-00000000000c'
const db = new PGlite()
const as = async (uid, sql, role = 'authenticated') => {
  await db.exec(`set role ${role}; select set_config('test.uid','${uid ?? ''}',false);`)
  try { return await db.query(sql) } finally { await db.exec('reset role') }
}

test('permisos de la base de datos', async (t) => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${A}'),('${B}'),('${C}');`)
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
  await t.test('las fechas del historial las pone la base de datos', async () => {
    await as(A, `insert into public.cards(item_id, obtained, obtained_at) values ('0004-charmander', true, '2099-01-01')`)
    let r = (await as(A, `select obtained_at, final_at from public.cards where item_id='0004-charmander'`)).rows[0]
    assert.ok(r.obtained_at <= new Date(), 'una fecha futura se cambia por ahora')
    assert.equal(r.final_at, null)
    const first = r.obtained_at
    await as(A, `update public.cards set final=true, obtained_at='2020-01-01' where item_id='0004-charmander'`)
    r = (await as(A, `select obtained_at, final_at from public.cards where item_id='0004-charmander'`)).rows[0]
    assert.equal(+r.obtained_at, +first, 'si ya estaba conseguida, su fecha no se puede cambiar')
    assert.ok(r.final_at)
    await as(A, `update public.cards set obtained=false, final=false where item_id='0004-charmander'`)
    r = (await as(A, `select obtained_at, final_at from public.cards where item_id='0004-charmander'`)).rows[0]
    assert.deepEqual([r.obtained_at, r.final_at], [null, null], 'si falta, no hay fechas')
    await as(A, `update public.cards set obtained=true, obtained_at='2024-05-01' where item_id='0004-charmander'`)
    r = (await as(A, `select obtained_at from public.cards where item_id='0004-charmander'`)).rows[0]
    assert.equal(r.obtained_at.toISOString().slice(0, 10), '2024-05-01', 'al deshacer se respeta la fecha que tenía')
  })
  await t.test('compartir: el enlace enseña la colección sin notas, y nada más', async () => {
    await as(A, `update public.cards set notes='privado', annotation='privada' where item_id='0001-bulbasaur'`)
    const token = (await as(A, 'insert into public.shares default values returning token')).rows[0].token
    const got = (await as(null, `select public.shared_collection('${token}') as c`, 'anon')).rows[0].c
    assert.ok(got.cards.length >= 1)
    assert.ok(got.cards.every((c) => !('notes' in c) && !('annotation' in c)), 'sin notas ni anotaciones')
    assert.ok(got.cards.some((c) => c.item_id === '0001-bulbasaur' && c.obtained))
    assert.equal((await as(null, `select public.shared_collection('${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}') as c`, 'anon')).rows[0].c, null, 'un código inventado no da nada')
    await assert.rejects(as(null, 'select * from public.shares', 'anon'), /permission denied/)
    assert.equal((await as(B, 'select * from public.shares')).rows.length, 0, 'nadie ve el enlace de otro')
    assert.equal((await as(B, 'delete from public.shares')).affectedRows, 0, 'ni lo borra')
    await assert.rejects(as(B, `insert into public.shares(user_id) values ('${A}')`), /row-level security|duplicate/)
    assert.equal((await as(A, 'delete from public.shares')).affectedRows, 1)
    assert.equal((await as(null, `select public.shared_collection('${token}') as c`, 'anon')).rows[0].c, null, 'al dejar de compartir el enlace deja de funcionar')
  })
  await t.test('perfiles: nombre único y con formato, y cada uno cambia solo el suyo', async () => {
    await as(A, `insert into public.profiles(username, display_name) values ('ash_k', 'Ash')`)
    await assert.rejects(as(B, `insert into public.profiles(username) values ('ash_k')`), /duplicate|unique/, 'no se repite')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('Ash_K')`), /check constraint/, 'solo minúsculas')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('ab')`), /check constraint/, 'mínimo 3')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('hola tú')`), /check constraint/)
    await assert.rejects(as(B, `insert into public.profiles(user_id, username) values ('${C}', 'otro')`), /row-level security|permission denied/, 'no se crea el de otro')
    await as(B, `insert into public.profiles(username) values ('misty')`)
    await as(C, `insert into public.profiles(username) values ('brock')`)
    assert.equal((await as(B, `update public.profiles set display_name='X' where username='ash_k'`)).affectedRows, 0, 'no cambia el de otro')
    assert.equal((await as(B, `delete from public.profiles where username='ash_k'`)).affectedRows, 0)
    await assert.rejects(as(A, `update public.profiles set avatar_path='${B}/a.webp'`), /check constraint/, 'la foto va en su carpeta')
    assert.equal((await as(A, `update public.profiles set avatar_path='${A}/foto-1.webp'`)).affectedRows, 1)
    await assert.rejects(as(null, 'select * from public.profiles', 'anon'), /permission denied/, 'sin cuenta no se ven perfiles')
    const found = (await as(B, `select * from public.search_profiles('as')`)).rows
    assert.deepEqual(found.map((r) => r.username), ['ash_k'])
    assert.equal((await as(A, `select * from public.search_profiles('as')`)).rows.length, 0, 'no se encuentra a sí mismo')
  })
  await t.test('amigos: pedir, aceptar, ver la colección sin notas y dejarlo', async () => {
    const friendOf = async (uid, name) => (await as(uid, `select public.friend_collection('${name}') as c`)).rows[0].c
    await as(A, `update public.cards set notes='privado' where item_id='0001-bulbasaur'`)
    assert.equal(await friendOf(B, 'ash_k'), null, 'sin amistad no se ve')
    assert.equal((await as(B, `select public.befriend('ash_k') as s`)).rows[0].s, 'pending')
    assert.equal((await as(B, `select public.befriend('ash_k') as s`)).rows[0].s, 'pending', 'pedirla otra vez no duplica')
    assert.equal(await friendOf(B, 'ash_k'), null, 'pendiente no basta')
    assert.equal((await as(B, `update public.friendships set status='accepted'`)).affectedRows, 0, 'quien la pide no la acepta')
    await assert.rejects(as(B, `insert into public.friendships(requester, addressee, status) values ('${B}', '${C}', 'accepted')`), /permission denied|row-level security/)
    assert.equal((await as(C, 'select * from public.friendships')).rows.length, 0, 'nadie más ve las solicitudes')
    const mine = (await as(A, 'select * from public.my_friends()')).rows
    assert.deepEqual(mine.map((r) => [r.username, r.status, r.outgoing]), [['misty', 'pending', false]])
    assert.equal((await as(A, `select public.befriend('MISTY') as s`)).rows[0].s, 'accepted', 'pedirla de vuelta la acepta')
    const got = await friendOf(B, 'ash_k')
    assert.equal(got.profile.username, 'ash_k')
    assert.ok(got.cards.some((c) => c.item_id === '0001-bulbasaur'))
    assert.ok(got.cards.every((c) => !('notes' in c) && !('annotation' in c)), 'sin notas')
    assert.ok(await friendOf(A, 'misty'), 'va en los dos sentidos')
    assert.equal(await friendOf(C, 'ash_k'), null, 'quien no es amigo no ve nada')
    await assert.rejects(as(null, `select public.friend_collection('ash_k')`, 'anon'), /permission denied/)
    await assert.rejects(as(A, `select public.collection_of('${C}')`), /permission denied/, 'la función interna no se puede llamar')
    assert.equal((await as(A, `select public.befriend('ash_k') as s`)).rows[0].s, 'none', 'no puedes ser tu amigo')
    assert.equal((await as(A, `select public.befriend('nadie') as s`)).rows[0].s, 'none')
    await as(C, `select public.unfriend('ash_k')`)
    assert.ok(await friendOf(B, 'ash_k'), 'un tercero no rompe la amistad')
    await as(B, `select public.unfriend('ash_k')`)
    assert.equal(await friendOf(B, 'ash_k'), null)
    assert.equal(await friendOf(A, 'misty'), null)
  })
  await t.test('borrar cuenta borra solo la propia', async () => {
    await as(B, `insert into public.cards(item_id) values ('0001-bulbasaur')`)
    await as(A, 'select public.delete_my_account()')
    assert.deepEqual((await db.query('select id from auth.users order by id')).rows, [{ id: B }, { id: C }])
    assert.equal((await db.query('select * from public.cards')).rows.length, 1)
  })
})
