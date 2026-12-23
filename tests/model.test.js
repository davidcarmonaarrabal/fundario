import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS, slotsFor, tally } from '../src/model.js'

const ids = (slots) => slots.flatMap((s) => s.items.map((i) => i.id))
const slotOf = (slots, num) => slots.filter((s) => s.num === num)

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
