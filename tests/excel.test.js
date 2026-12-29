import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import read from 'read-excel-file/universal-single-thread'
import write from 'write-excel-file/universal-single-thread'
import { parseSheets, toRows } from '../src/excel.js'
import { slotsFor, tally } from '../src/model.js'
import { setLang } from '../src/i18n.js'

test('exportar e importar conserva los datos', async () => {
  const a = parseSheets([{ data: [['Nº', 'Nombre', 'Obtenida', 'Definitiva', 'Set', 'Año', 'Cambiar funda', 'Carta TCGdex', 'Imagen TCGdex', 'Carta que busco (TCGdex)', 'Carta que busco (imagen)', 'Carta que busco'],
    [1, 'Bulbasaur', 'Sí', 'Sí', 'Jungle', 1999, null, 'base2-1', 'https://assets.tcgdex.net/en/base/base2/1'], [4, 'Charmander', null, null, null, null, null, null, null, 'base1-46', 'https://assets.tcgdex.net/en/base/base1/46', 'Base Set · 46/102'],
    [58, 'Growlithe de Hissui', 'Sí', null, null, null, 'Sí'], [2, 'Ivysaur'], [9999, 'Nadie', 'Sí']] }])
  assert.equal(a.cards.length, 3)
  assert.equal(a.cards[1].want_id, 'base1-46')
  assert.deepEqual(a.unknown, ['Nadie'])
  const cards = Object.fromEntries(a.cards.map((c) => [c.item_id, c]))
  const blob = await write(toRows(cards), { sheet: 'Colección' }).toBlob()
  assert.deepEqual(parseSheets(await read(blob)).cards, a.cards)
})

test('importa un Excel exportado en inglés y nombres antiguos', async () => {
  setLang('en')
  const a = parseSheets([{ data: [['Nº', 'Name', 'Obtained', 'Final', 'Language'],
    [555, 'Galarian Darmanitan Zen Mode', 'Yes', 'Yes', 'Inglés'], [77, 'Ponyta Galar', 'Yes'], [413, 'Wormadan Arena', 'Yes']] }])
  assert.deepEqual(a.unknown, [])
  assert.deepEqual(a.cards.map((c) => c.item_id), ['0555-darmanitan-de-galar-forma-daruma', '0077-ponyta-galar', '0413-wormadan-arena'])
  const cards = Object.fromEntries(a.cards.map((c) => [c.item_id, c]))
  const rows = toRows(cards)
  assert.equal(rows[0][2].value, 'Name')
  const blob = await write(rows, { sheet: 'Collection' }).toBlob()
  const byId = (l) => [...l].sort((x, y) => x.item_id.localeCompare(y.item_id))
  assert.deepEqual(byId(parseSheets(await read(blob)).cards), byId(a.cards))
  setLang('es')
})
const real = process.env.EXCEL
test('Excel real', { skip: !real }, async () => {
  const { cards, unknown } = parseSheets(await read(new Blob([fs.readFileSync(real)])))
  assert.deepEqual(unknown, [])
  console.log(tally(slotsFor({}), Object.fromEntries(cards.map((c) => [c.item_id, c]))))
})
