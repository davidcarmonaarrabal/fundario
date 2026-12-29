import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ITEMS, artOf, binderPages, binderSize, cleanCard, history, pickItem, slotsFor, stamp, tally, wantOf } from '../src/model.js'

const ids = (slots) => slots.flatMap((s) => s.items.map((i) => i.id))
const slotOf = (slots, num) => slots.filter((s) => s.num === num)

test('carta que se busca', () => {
  const want = { want_id: 'base1-44', want_image: 'https://assets.tcgdex.net/en/base/base1/44', want_info: 'Base Set · 44/102' }
  const c = cleanCard({ item_id: '0001-bulbasaur', ...want })
  assert.deepEqual(wantOf(c), { id: want.want_id, image: want.want_image, info: want.want_info })
  assert.equal(c.obtained, false, 'buscarla no es tenerla')
  assert.equal(wantOf({ ...c, obtained: true, final: true }), null, 'con la definitiva ya no se busca')
  assert.equal(cleanCard({ item_id: 'x', ...want, want_image: 'https://malicioso.example/x' }).want_id, null)
  // En una casilla de varias formas manda la que tiene carta elegida, salvo que haya otra conseguida.
  const slot = slotOf(slotsFor({ alt: false }), 412)[0], [a, b] = slot.items.map((i) => i.id)
  assert.equal(pickItem(slot, {}).id, a)
  assert.equal(pickItem(slot, { [b]: { ...c, item_id: b } }).id, b)
  assert.equal(pickItem(slot, { [a]: { obtained: true }, [b]: { ...c, item_id: b } }).id, a)
})

test('con todo activado cuenta cada carta del catálogo', () => {
  const all = slotsFor({})
  assert.equal(all.length, ITEMS.length)
  assert.equal(all.length, 1272)
})

test('cada opción quita su grupo', () => {
  const noMega = slotsFor({ mega: false })
  assert.ok(!ids(noMega).includes('0006-mega-charizard-x'))
  assert.ok(!ids(noMega).includes('0658-greninja-ash'), 'Greninja-Ash cuenta como Mega')
  assert.ok(!ids(noMega).includes('0382-kyogre-primigenio'), 'los Primigenios cuentan como Mega')
  const noGmax = slotsFor({ gmax: false })
  assert.ok(!ids(noGmax).includes('0890-eternatus-eternamax'), 'Eternamax cuenta como Gigamax')
  const noReg = slotsFor({ regional: false })
  assert.ok(!ids(noReg).includes('0077-ponyta-galar'))
  assert.ok(!ids(noReg).includes('0555-darmanitan-de-galar-forma-daruma'))
})

test('sin formas alternativas', () => {
  const s = slotsFor({ alt: false })
  // Con forma base: solo cuenta la base.
  assert.deepEqual(ids(slotOf(s, 555)), ['0555-darmanitan', '0555-darmanitan-de-galar'])
  assert.deepEqual(ids(slotOf(s, 351)), ['0351-castform'])
  assert.deepEqual(ids(slotOf(s, 800)), ['0800-necrozma'])
  // Sin forma base: una casilla que vale con cualquier forma.
  const burmy = slotOf(s, 412)
  assert.equal(burmy.length, 1)
  assert.equal(burmy[0].species, 'Burmy')
  assert.equal(burmy[0].items.length, 3)
  const t = tally(burmy, { '0412-burmy-basura': { obtained: true, final: true } })
  assert.equal(t.definitiva, 1)
  // Meowstic: una casilla de especie y su Mega aparte.
  assert.deepEqual(slotOf(s, 678).map((x) => x.items.length), [2, 1])
})

test('con formas alternativas se piden todas', () => {
  const s = slotsFor({ alt: true })
  assert.equal(slotOf(s, 412).length, 3)
  assert.equal(slotOf(s, 351).length, 4)
})

const CHARMELEON = ITEMS.find((i) => i.id === '0005-charmeleon')
test('enlace con TCGdex', () => {
  const ok = cleanCard({ item_id: '0005-charmeleon', tcg_id: 'sv03.5-005', tcg_image: 'https://assets.tcgdex.net/es/sv/sv03.5/005' })
  assert.equal(ok.tcg_id, 'sv03.5-005')
  assert.equal(artOf(CHARMELEON, ok), 'https://assets.tcgdex.net/es/sv/sv03.5/005/low.webp')
  // Una imagen de otro sitio no se acepta, y sin imagen tampoco se guarda el enlace.
  const bad = cleanCard({ item_id: '0005-charmeleon', tcg_id: 'x', tcg_image: 'https://malicioso.example/x' })
  assert.equal(bad.tcg_id, null)
  assert.equal(bad.tcg_image, null)
  assert.equal(artOf(CHARMELEON, bad), '/img/0005-charmeleon.webp')
})

test('idioma de búsqueda en TCGdex', async () => {
  const { searchLang } = await import('../src/tcgdex.js')
  const namesJa = JSON.parse(readFileSync(new URL('../src/names-ja.json', import.meta.url)))
  // Asiáticas → japonés; españolas → español; el resto de occidentales → inglés; sin idioma → el de la app.
  for (const l of ['Japonés', 'Coreano', 'Chino', 'japanese', 'Korean']) assert.equal(searchLang(l, 'es'), 'ja', l)
  for (const l of ['Español', 'español ', 'Spanish']) assert.equal(searchLang(l, 'en'), 'es', l)
  for (const l of ['Inglés', 'Francés', 'Italiano', 'Alemán', 'Portugués', 'Holandés']) assert.equal(searchLang(l, 'es'), 'en', l)
  assert.equal(searchLang('', 'en'), 'en')
  assert.equal(searchLang(null, 'es'), 'es')
  // Hay nombre japonés para cada especie del catálogo.
  assert.equal(namesJa.length, Math.max(...ITEMS.map((i) => i.num)))
  assert.equal(namesJa[5 - 1], 'リザード')
})

test('carpeta: reparte las casillas en páginas llenas', () => {
  const all = slotsFor({})
  const pages = binderPages(all, 9)
  assert.equal(pages.length, Math.ceil(all.length / 9))
  assert.ok(pages.every((p) => p.length === 9))
  assert.deepEqual(pages.flat().filter(Boolean), all, 'mismo orden y sin perder ninguna')
})

test('carpeta: con genBreak cada generación empieza en página nueva', () => {
  const all = slotsFor({})
  const pages = binderPages(all, 9, true)
  assert.deepEqual(pages.flat().filter(Boolean), all)
  for (const p of pages) {
    const gens = new Set(p.filter(Boolean).map((s) => s.gen))
    assert.equal(gens.size, 1, 'una página no mezcla generaciones')
    assert.ok(p.indexOf(null) === -1 || p.slice(p.indexOf(null)).every((s) => s === null), 'los huecos van al final')
  }
})

test('carpeta: formatos', () => {
  assert.deepEqual(binderSize('4x2'), { cols: 4, rows: 2, per: 8 })
  assert.deepEqual(binderSize('raro'), { cols: 3, rows: 3, per: 9 }, 'un valor desconocido usa 3×3')
})

test('historial: fechas al cambiar de estado', () => {
  const nueva = stamp(undefined, cleanCard({ item_id: '0001-bulbasaur', obtained: true }))
  assert.ok(nueva.obtained_at, 'al conseguirla se pone la fecha')
  assert.equal(nueva.final_at, null)
  const definitiva = stamp(nueva, cleanCard({ ...nueva, final: true, obtained_at: '2001-01-01' }))
  assert.equal(definitiva.obtained_at, nueva.obtained_at, 'si ya la tenías, se queda su fecha')
  assert.ok(definitiva.final_at)
  assert.equal(stamp(definitiva, cleanCard({ item_id: '0001-bulbasaur' })).obtained_at, null, 'si falta, sin fecha')
  assert.equal(cleanCard({ item_id: 'x', obtained: true, obtained_at: '3000-01-01' }).obtained_at, null, 'una fecha futura no vale')
})

test('historial: acumulado por mes', () => {
  const slots = slotsFor({})
  const cards = {
    '0001-bulbasaur': cleanCard({ item_id: '0001-bulbasaur', obtained: true, final: true, obtained_at: '2026-10-05T10:00:00Z', final_at: '2026-12-01T10:00:00Z' }),
    '0004-charmander': cleanCard({ item_id: '0004-charmander', obtained: true, obtained_at: '2026-11-20T10:00:00Z' }),
    '0007-squirtle': cleanCard({ item_id: '0007-squirtle', obtained: true }),
  }
  const h = history(slots, cards, new Date('2026-12-28'))
  assert.deepEqual(h.months, ['2026-10', '2026-11', '2026-12'])
  assert.deepEqual(h.got, [1, 2, 2])
  assert.deepEqual(h.fin, [0, 0, 1])
  assert.equal(h.undated, 1, 'las que no tienen fecha van aparte')
})
