import rows from './catalog.json' with { type: 'json' }

export const ITEMS = rows.map(([id, gen, num, name, form]) => ({ id, gen, num, name, form }))
export const GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
export const FORMS = [...new Set(ITEMS.map((i) => i.form))]

export const FALTA = 'falta', MEJORABLE = 'mejorable', DEFINITIVA = 'definitiva'
export const LABEL = { falta: 'Falta', mejorable: 'Mejorable', definitiva: 'Definitiva' }

export const stateOf = (c) => (c?.final ? DEFINITIVA : c?.obtained ? MEJORABLE : FALTA)
export const withState = (s) => ({ obtained: s !== FALTA, final: s === DEFINITIVA })
export const nextState = { falta: MEJORABLE, mejorable: DEFINITIVA, definitiva: FALTA }

// Campos de texto de la ficha y su longitud máxima (la misma que en schema.sql).
export const TEXT = {
  era: 80, set_name: 120, category: 80, annotation: 160, number: 40, language: 40, year: 10, artist: 120, notes: 1000,
}

export const norm = (s) => String(s ?? '').replace('♀', ' hembra').replace('♂', ' macho')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/hissui/g, 'hisui').replace(/[^a-z0-9]/g, '')

export const emptyCard = (item_id) => ({
  item_id, obtained: false, final: false, change_sleeve: false,
  ...Object.fromEntries(Object.keys(TEXT).map((k) => [k, null])),
})

export function cleanCard(c) {
  const out = { ...emptyCard(c.item_id), final: !!c.final, obtained: !!(c.obtained || c.final), change_sleeve: !!c.change_sleeve }
  for (const [k, max] of Object.entries(TEXT)) out[k] = String(c[k] ?? '').trim().slice(0, max) || null
  return out
}

export function tally(items, cards) {
  const t = { falta: 0, mejorable: 0, definitiva: 0, total: items.length }
  for (const i of items) t[stateOf(cards[i.id])]++
  return t
}
