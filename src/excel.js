import { ITEMS, TEXT, LABEL, cleanCard, norm, stateOf } from './model.js'

const HEADERS = {
  Obtenida: 'obtained', Definitiva: 'final', Era: 'era', Set: 'set_name', Categoría: 'category', Anotación: 'annotation',
  Numeración: 'number', Idioma: 'language', Año: 'year', Artista: 'artist', 'Cambiar funda': 'change_sleeve', Notas: 'notes',
}
const BOOL = new Set(['obtained', 'final', 'change_sleeve'])
const text = (v) => (v instanceof Date ? `${v.getUTCDate()}/${v.getUTCMonth() + 1}` : String(v ?? '').trim())

// Convierte las hojas de un Excel en fichas. Devuelve también los nombres que no reconoce.
export function parseSheets(sheets) {
  const byKey = new Map(ITEMS.map((i) => [`${i.num}|${norm(i.name)}`, i.id]))
  for (const { data } of sheets) {
    const head = (data[0] || []).map(text)
    const iName = head.indexOf('Nombre'), iNum = head.indexOf('Nº')
    if (iName < 0 || iNum < 0) continue
    const cards = [], unknown = []
    for (const row of data.slice(1)) {
      if (!text(row[iName])) continue
      const c = {}
      let some = false
      for (const [h, k] of Object.entries(HEADERS)) {
        const i = head.indexOf(h)
        const v = i < 0 ? '' : text(row[i])
        c[k] = BOOL.has(k) ? /^(s[ií]|y|x|true)$/i.test(v) : v
        if (c[k]) some = true
      }
      const id = byKey.get(`${Number(row[iNum])}|${norm(row[iName])}`)
      if (!id) unknown.push(text(row[iName]))
      else if (some) cards.push(cleanCard({ ...c, item_id: id }))
    }
    return { cards, unknown }
  }
  throw new Error('No encuentro una hoja con las columnas «Nº» y «Nombre». Usa la hoja Colección del Excel.')
}

export async function readFile(file) {
  const { default: read } = await import('read-excel-file/universal-single-thread')
  let sheets
  try { sheets = await read(file) } catch { throw new Error('No se ha podido abrir. Comprueba que es un archivo .xlsx.') }
  return parseSheets(sheets)
}

export function toRows(cards) {
  const head = ['Gen', 'Nº', 'Nombre', 'Forma', 'Estado', ...Object.keys(HEADERS)]
  const cell = (value) => (value === '' || value == null ? null : { value, type: typeof value === 'number' ? Number : String })
  return [
    head.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#43214a', textColor: '#ffffff' })),
    ...ITEMS.map((i) => {
      const c = cards[i.id] || {}
      return [i.gen, i.num, i.name, i.form, LABEL[stateOf(c)],
        ...Object.values(HEADERS).map((k) => (BOOL.has(k) ? (c[k] ? 'Sí' : '') : c[k]))].map(cell)
    }),
  ]
}

export async function exportFile(cards) {
  const { default: write } = await import('write-excel-file/universal-single-thread')
  const widths = [6, 7, 26, 11, 12, 11, 11, 22, 26, 18, 28, 14, 12, 8, 22, 10, 30]
  const blob = await write(toRows(cards), { sheet: 'Colección', stickyRowsCount: 1, columns: widths.map((width) => ({ width })) }).toBlob()
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'Mi coleccion.xlsx' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
