import { ITEMS, cleanCard, norm, stateOf } from './model.js'
import { formName, getLang, nameOf, t } from './i18n.js'

// Columnas de la ficha: campo, cabecera en español y en inglés.
const COLUMNS = [
  ['obtained', 'Obtenida', 'Obtained'], ['final', 'Definitiva', 'Final'], ['era', 'Era', 'Era'], ['set_name', 'Set', 'Set'],
  ['category', 'Categoría', 'Category'], ['annotation', 'Anotación', 'Annotation'], ['number', 'Numeración', 'Number'],
  ['language', 'Idioma', 'Language'], ['year', 'Año', 'Year'], ['artist', 'Artista', 'Illustrator'],
  ['change_sleeve', 'Cambiar funda', 'Change sleeve'], ['notes', 'Notas', 'Notes'],
  ['tcg_id', 'Carta TCGdex', 'TCGdex card'], ['tcg_image', 'Imagen TCGdex', 'TCGdex image'],
  ['want_info', 'Carta que busco', 'Card I want'], ['want_id', 'Carta que busco (TCGdex)', 'Card I want (TCGdex)'], ['want_image', 'Carta que busco (imagen)', 'Card I want (image)'],
]
const FIXED = { es: ['Gen', 'Nº', 'Nombre', 'Forma', 'Estado'], en: ['Gen', 'Nº', 'Name', 'Form', 'Status'] }
const BOOL = new Set(['obtained', 'final', 'change_sleeve'])
const YES = /^(s[ií]|y|yes|x|true)$/i
const text = (v) => (v instanceof Date ? `${v.getUTCDate()}/${v.getUTCMonth() + 1}` : String(v ?? '').trim())

// Convierte las hojas de un Excel en fichas. Devuelve también los nombres que no reconoce.
export function parseSheets(sheets) {
  const byKey = new Map()
  for (const i of ITEMS) { byKey.set(`${i.num}|${norm(i.name)}`, i.id); byKey.set(`${i.num}|${norm(i.en)}`, i.id) }
  for (const { data } of sheets) {
    const head = (data[0] || []).map(text)
    const iName = Math.max(head.indexOf('Nombre'), head.indexOf('Name')), iNum = head.indexOf('Nº')
    if (iName < 0 || iNum < 0) continue
    const at = Object.fromEntries(COLUMNS.map(([k, es, en]) => [k, Math.max(head.indexOf(es), head.indexOf(en))]))
    const cards = [], unknown = []
    for (const row of data.slice(1)) {
      if (!text(row[iName])) continue
      const c = {}
      let some = false
      for (const [k] of COLUMNS) {
        const v = at[k] < 0 ? '' : text(row[at[k]])
        c[k] = BOOL.has(k) ? YES.test(v) : v
        if (c[k]) some = true
      }
      const id = byKey.get(`${Number(row[iNum])}|${norm(row[iName])}`)
      if (!id) unknown.push(text(row[iName]))
      else if (some) cards.push(cleanCard({ ...c, item_id: id }))
    }
    return { cards, unknown }
  }
  throw new Error(t('excel.noSheet'))
}

export async function readFile(file) {
  const { default: read } = await import('read-excel-file/universal-single-thread')
  let sheets
  try { sheets = await read(file) } catch { throw new Error(t('excel.bad')) }
  return parseSheets(sheets)
}

export function toRows(cards) {
  const en = getLang() === 'en'
  const head = [...FIXED[en ? 'en' : 'es'], ...COLUMNS.map(([, es, eng]) => (en ? eng : es))]
  const yes = en ? 'Yes' : 'Sí'
  const cell = (value) => (value === '' || value == null ? null : { value, type: typeof value === 'number' ? Number : String })
  return [
    head.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#43214a', textColor: '#ffffff' })),
    ...ITEMS.map((i) => {
      const c = cards[i.id] || {}
      return [i.gen, i.num, nameOf(i), formName(i.form), t(`state.${stateOf(c)}`),
        ...COLUMNS.map(([k]) => (BOOL.has(k) ? (c[k] ? yes : '') : c[k]))].map(cell)
    }),
  ]
}

export async function exportFile(cards) {
  const { default: write } = await import('write-excel-file/universal-single-thread')
  const widths = [6, 7, 30, 12, 12, 11, 11, 22, 26, 18, 28, 14, 12, 8, 22, 10, 30, 16, 44, 36, 16, 44]
  const blob = await write(toRows(cards), { sheet: t('excel.sheet'), stickyRowsCount: 1, columns: widths.map((width) => ({ width })) }).toBlob()
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: t('excel.file') })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
