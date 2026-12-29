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
    await assert.rejects(as(A, `update public.cards set want_id='x', want_image='https://malicioso.example/x'`), /check constraint/)
    await as(A, `update public.cards set want_id='base1-44', want_image='https://assets.tcgdex.net/en/base/base1/44', want_info='Base Set' where item_id='0001-bulbasaur'`)
    const token = (await as(A, 'insert into public.shares default values returning token')).rows[0].token
    const got = (await as(null, `select public.shared_collection('${token}') as c`, 'anon')).rows[0].c
    assert.ok(got.cards.length >= 1)
    assert.ok(got.cards.every((c) => !('notes' in c) && !('annotation' in c)), 'sin notas ni anotaciones')
    assert.ok(got.cards.some((c) => c.item_id === '0001-bulbasaur' && c.obtained && c.want_id === 'base1-44'), 'con la carta que busca')
    assert.equal((await as(null, `select public.shared_collection('${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}') as c`, 'anon')).rows[0].c, null, 'un código inventado no da nada')
    await assert.rejects(as(null, 'select * from public.shares', 'anon'), /permission denied/)
    assert.equal((await as(B, 'select * from public.shares')).rows.length, 0, 'nadie ve el enlace de otro')
    assert.equal((await as(B, 'delete from public.shares')).affectedRows, 0, 'ni lo borra')
    await assert.rejects(as(B, `insert into public.shares(user_id) values ('${A}')`), /row-level security|duplicate/)
    assert.equal((await as(A, 'delete from public.shares')).affectedRows, 1)
    assert.equal((await as(null, `select public.shared_collection('${token}') as c`, 'anon')).rows[0].c, null, 'al dejar de compartir el enlace deja de funcionar')
  })
  await t.test('perfiles: nombre único y con formato, y cada uno ve y cambia solo el suyo', async () => {
    await as(A, `insert into public.profiles(username, display_name) values ('ash_k', 'Ash')`)
    await assert.rejects(as(B, `insert into public.profiles(username) values ('ash_k')`), /duplicate|unique/, 'no se repite')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('Ash_K')`), /check constraint/, 'solo minúsculas')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('ab')`), /check constraint/, 'mínimo 3')
    await assert.rejects(as(B, `insert into public.profiles(username) values ('hola tú')`), /check constraint/)
    for (const name of ['admin', 'soporte', 'fundario_oficial'])
      await assert.rejects(as(B, `insert into public.profiles(username) values ('${name}')`), /check constraint/, `${name} está reservado`)
    for (const bad of ['Ash\u202Egnp', 'A\u200Bsh', '   ', 'Ash\u0007'])
      await assert.rejects(as(B, `insert into public.profiles(username, display_name) values ('bbb', '${bad}')`), /check constraint/, 'sin caracteres invisibles')
    await assert.rejects(as(B, `insert into public.profiles(user_id, username) values ('${C}', 'otro')`), /row-level security|permission denied/, 'no se crea el de otro')
    await as(B, `insert into public.profiles(username, display_name) values ('misty', 'Misty Ñandú')`)
    await as(C, `insert into public.profiles(username) values ('brock')`)
    assert.deepEqual((await as(B, 'select username from public.profiles')).rows, [{ username: 'misty' }], 'solo se ve el propio perfil')
    assert.equal((await as(B, `update public.profiles set display_name='X' where username='ash_k'`)).affectedRows, 0, 'no cambia el de otro')
    assert.equal((await as(B, `delete from public.profiles where username='ash_k'`)).affectedRows, 0)
    await assert.rejects(as(A, `update public.profiles set avatar_path='${B}/a.webp'`), /check constraint/, 'la foto va en su carpeta')
    assert.equal((await as(A, `update public.profiles set avatar_path='${A}/foto-1.webp'`)).affectedRows, 1)
    await assert.rejects(as(null, 'select * from public.profiles', 'anon'), /permission denied/, 'sin cuenta no se ven perfiles')
    await assert.rejects(as(null, `select public.search_profiles('ash')`, 'anon'), /permission denied/)
    const found = (await as(B, `select * from public.search_profiles('ash')`)).rows
    assert.deepEqual(found, [{ username: 'ash_k', display_name: 'Ash', avatar_path: `${A}/foto-1.webp` }], 'sin el identificador interno')
    assert.equal((await as(B, `select * from public.search_profiles('as')`)).rows.length, 0, 'hacen falta 3 letras')
    assert.equal((await as(A, `select * from public.search_profiles('ash')`)).rows.length, 0, 'no se encuentra a sí mismo')
    assert.equal((await as(B, `select public.username_available('ash_k') as ok`)).rows[0].ok, false)
    assert.equal((await as(A, `select public.username_available('ash_k') as ok`)).rows[0].ok, true, 'el propio cuenta como libre')
    assert.equal((await as(B, `select public.username_available('libre') as ok`)).rows[0].ok, true)
    assert.equal((await as(B, `select public.username_available('Admin') as ok`)).rows[0].ok, false, 'los reservados no salen libres')
  })
  await t.test('amigos: pedir, aceptar, ver la colección sin notas y dejarlo', async () => {
    const friendOf = async (uid, name) => (await as(uid, `select public.friend_collection('${name}') as c`)).rows[0].c
    const ask = async (uid, name) => (await as(uid, `select public.befriend('${name}') as s`)).rows[0].s
    const mine = async (uid) => (await as(uid, 'select * from public.my_friends()')).rows.map((r) => [r.username, r.status, r.outgoing])
    await as(A, `update public.cards set notes='privado' where item_id='0001-bulbasaur'`)
    assert.equal(await friendOf(B, 'ash_k'), null, 'sin amistad no se ve')
    assert.equal(await ask(B, 'ash_k'), 'pending')
    assert.equal(await ask(B, 'ash_k'), 'pending', 'pedirla otra vez no duplica')
    assert.equal(await friendOf(B, 'ash_k'), null, 'pendiente no basta')
    await assert.rejects(as(B, `update public.friendships set status='accepted'`), /permission denied/, 'la tabla no se toca directamente')
    await assert.rejects(as(B, `insert into public.friendships(requester, addressee, status) values ('${B}', '${C}', 'accepted')`), /permission denied/)
    await assert.rejects(as(C, 'select * from public.friendships'), /permission denied/)
    assert.deepEqual(await mine(A), [['misty', 'pending', false]])
    assert.deepEqual(await mine(C), [], 'nadie más ve las solicitudes')
    assert.equal(await ask(A, 'MISTY'), 'accepted', 'pedirla de vuelta la acepta')
    const got = await friendOf(B, 'ash_k')
    assert.equal(got.profile.username, 'ash_k')
    assert.ok(got.cards.some((c) => c.item_id === '0001-bulbasaur'))
    assert.ok(got.cards.every((c) => !('notes' in c) && !('annotation' in c)), 'sin notas')
    assert.ok(await friendOf(A, 'misty'), 'va en los dos sentidos')
    assert.equal(await friendOf(C, 'ash_k'), null, 'quien no es amigo no ve nada')
    await assert.rejects(as(null, `select public.friend_collection('ash_k')`, 'anon'), /permission denied/)
    await assert.rejects(as(A, `select public.collection_of('${C}')`), /permission denied/, 'la función interna no se puede llamar')
    assert.equal(await ask(A, 'ash_k'), 'none', 'no puedes ser tu amigo')
    assert.equal(await ask(A, 'nadie'), 'none')
    await as(C, `select public.unfriend('ash_k')`)
    assert.ok(await friendOf(B, 'ash_k'), 'un tercero no rompe la amistad')
    // Novedades: cuántas cartas por amigo y día, solo entre amigos.
    const news = async (uid, off = 0) => (await as(uid, `select username, day::text as day, total, first_at, last_at from public.friends_news(${off})`)).rows
    await as(A, 'delete from public.cards')
    await db.exec(`insert into public.cards(user_id, item_id, obtained, obtained_at) values
      ('${A}', '0001-bulbasaur', true, date_trunc('day', now(), 'UTC') - interval '2 days' + interval '10 hours'),
      ('${A}', '0002-ivysaur', true, date_trunc('day', now(), 'UTC') - interval '2 days' + interval '23 hours 30 minutes'),
      ('${A}', '0004-charmander', true, date_trunc('day', now(), 'UTC') - interval '5 days' + interval '10 hours'),
      ('${A}', '0005-charmeleon', true, now() - interval '40 days'), ('${A}', '0007-squirtle', false, null)`)
    const seen = await news(B)
    assert.deepEqual(seen.map((n) => [n.username, n.total]), [['ash_k', 2], ['ash_k', 1]], 'agrupa por día, sin las antiguas ni las que faltan')
    assert.ok(seen[0].first_at < seen[0].last_at)
    assert.deepEqual((await news(B, -60)).map((n) => n.total), [1, 1, 1], 'el día es el de quien mira')
    assert.equal((await news(B, 99999999)).length > 0, true, 'un desfase absurdo no rompe nada')
    assert.deepEqual(await news(A), [], 'las propias no salen')
    assert.deepEqual(await news(C), [], 'quien no es amigo no ve nada')
    await assert.rejects(as(null, 'select * from public.friends_news(0)', 'anon'), /permission denied/)
    await as(B, `select public.unfriend('ash_k')`)
    assert.equal(await friendOf(B, 'ash_k'), null)
    assert.deepEqual(await news(B), [], 'al dejar de ser amigos desaparecen')
    assert.equal(await friendOf(A, 'misty'), null)
  })
  await t.test('amigos: una solicitud rechazada no se puede repetir', async () => {
    const ask = async (uid, name) => (await as(uid, `select public.befriend('${name}') as s`)).rows[0].s
    const mine = async (uid) => (await as(uid, 'select * from public.my_friends()')).rows.map((r) => [r.username, r.status, r.outgoing])
    assert.equal(await ask(C, 'ash_k'), 'pending')
    await as(A, `select public.unfriend('brock')`)
    assert.deepEqual(await mine(A), [], 'quien la rechaza ya no la ve')
    assert.deepEqual(await mine(C), [['ash_k', 'pending', true]], 'quien la envió no sabe que se ha rechazado')
    assert.equal(await ask(C, 'ash_k'), 'pending', 'insistir no hace nada')
    assert.deepEqual(await mine(A), [], 'y no le vuelve a llegar')
    assert.equal(await ask(A, 'brock'), 'accepted', 'quien la rechazó puede cambiar de idea')
    await as(A, `select public.unfriend('brock')`)
  })
  await t.test('amigos: como mucho 30 solicitudes sin responder', async () => {
    const ids = Array.from({ length: 31 }, (_, i) => `00000000-0000-0000-0001-${String(i).padStart(12, '0')}`)
    await db.exec(`insert into auth.users(id) values ${ids.map((id) => `('${id}')`).join()};
      insert into public.profiles(user_id, username) values ${ids.map((id, i) => `('${id}', 'fan_${i}')`).join()};`)
    for (let i = 0; i < 30; i++) await as(C, `select public.befriend('fan_${i}')`)
    await assert.rejects(as(C, `select public.befriend('fan_30')`), /friend limit/)
    await as(C, `select public.unfriend('fan_0')`)
    assert.equal((await as(C, `select public.befriend('fan_30') as s`)).rows[0].s, 'pending', 'al cancelar una, queda sitio')
    await db.exec(`delete from auth.users where id in (${ids.map((id) => `'${id}'`).join()})`)
  })
  await t.test('borrar cuenta borra solo la propia', async () => {
    await as(B, `insert into public.cards(item_id) values ('0001-bulbasaur')`)
    await as(A, 'select public.delete_my_account()')
    assert.deepEqual((await db.query('select id from auth.users order by id')).rows, [{ id: B }, { id: C }])
    assert.equal((await db.query('select * from public.cards')).rows.length, 1)
  })
})
