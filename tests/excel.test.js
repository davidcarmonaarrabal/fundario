import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import read from 'read-excel-file/universal-single-thread'
import write from 'write-excel-file/universal-single-thread'
import { parseSheets, toRows } from '../src/excel.js'
import { ITEMS, tally } from '../src/model.js'

test('exportar e importar conserva los datos', async () => {
  const a = parseSheets([{ data: [['Nº', 'Nombre', 'Obtenida', 'Definitiva', 'Set', 'Año', 'Cambiar funda'],
    [1, 'Bulbasaur', 'Sí', 'Sí', 'Jungle', 1999, null], [58, 'Growlithe de Hissui', 'Sí', null, null, null, 'Sí'], [2, 'Ivysaur'], [9999, 'Nadie', 'Sí']] }])
  assert.equal(a.cards.length, 2)
  assert.deepEqual(a.unknown, ['Nadie'])
  const cards = Object.fromEntries(a.cards.map((c) => [c.item_id, c]))
  const blob = await write(toRows(cards), { sheet: 'Colección' }).toBlob()
  assert.deepEqual(parseSheets(await read(blob)).cards, a.cards)
})
const real = process.env.EXCEL
test('Excel real', { skip: !real }, async () => {
  const { cards, unknown } = parseSheets(await read(new Blob([fs.readFileSync(real)])))
  assert.deepEqual(unknown, [])
  console.log(tally(ITEMS, Object.fromEntries(cards.map((c) => [c.item_id, c]))))
})
