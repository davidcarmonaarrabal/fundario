import rows from './catalog.json' with { type: 'json' }
import withImage from './images.json' with { type: 'json' }
import { cardImage, validImage } from './tcgdex.js'

// Qué opción hace falta para que cuente cada tipo de forma.
const NEEDS = { Mega: 'mega', Gigamax: 'gmax', Alternativa: 'alt', Alola: 'regional', Galar: 'regional', Hisui: 'regional', Paldea: 'regional' }
export const OPTIONS = ['alt', 'mega', 'gmax', 'regional']

export const ITEMS = rows.map(([id, gen, num, name, form, en, alt]) => ({
  id, gen, num, name, en, form, needs: [NEEDS[form], alt && 'alt'].filter(Boolean),
}))
export const GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Ilustración de la carta, si la hay (la generan scripts/imagenes.mjs).
const IMAGES = new Set(withImage)
export const imageOf = (item) => (item && IMAGES.has(item.id) ? `/img/${item.id}.webp` : null)
// La imagen de la carta real si está enlazada con TCGdex; si no, la ilustración.
export const artOf = (item, card) => cardImage(card?.tcg_image) || imageOf(item)
export const FORMS = [...new Set(ITEMS.map((i) => i.form))]

export const FALTA = 'falta', MEJORABLE = 'mejorable', DEFINITIVA = 'definitiva'
export const STATES = [FALTA, MEJORABLE, DEFINITIVA]

export const stateOf = (c) => (c?.final ? DEFINITIVA : c?.obtained ? MEJORABLE : FALTA)
export const withState = (s) => ({ obtained: s !== FALTA, final: s === DEFINITIVA })
export const nextState = { falta: MEJORABLE, mejorable: DEFINITIVA, definitiva: FALTA }

// Campos de texto de la ficha y su longitud máxima (la misma que en schema.sql).
export const TEXT = {
  era: 80, set_name: 120, category: 80, annotation: 160, number: 40, language: 40, year: 10, artist: 120, notes: 1000,
}

export const norm = (s) => String(s ?? '').replace('♀', ' hembra').replace('♂', ' macho')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\bde\b/g, '').replace(/hissui/g, 'hisui').replace(/wormadan/g, 'wormadam').replace(/[^a-z0-9]/g, '')

export const emptyCard = (item_id) => ({
  item_id, obtained: false, final: false, change_sleeve: false,
  ...Object.fromEntries(Object.keys(TEXT).map((k) => [k, null])), tcg_id: null, tcg_image: null,
  want_id: null, want_image: null, want_info: null, obtained_at: null, final_at: null,
})

// Fecha válida y no futura en formato ISO, o null.
const dateOr = (v) => { const d = v ? new Date(v) : null; return d && !isNaN(d) && d <= new Date(Date.now() + 60000) ? d.toISOString() : null }

export function cleanCard(c) {
  const out = { ...emptyCard(c.item_id), final: !!c.final, obtained: !!(c.obtained || c.final), change_sleeve: !!c.change_sleeve }
  for (const [k, max] of Object.entries(TEXT)) out[k] = String(c[k] ?? '').trim().slice(0, max) || null
  // Carta enlazada con TCGdex: las dos cosas van juntas o ninguna.
  const id = String(c.tcg_id ?? '').trim().slice(0, 60)
  if (id && validImage(c.tcg_image) && c.tcg_image.length <= 200) Object.assign(out, { tcg_id: id, tcg_image: c.tcg_image })
  // La carta que se busca (para conseguirla o para mejorar la que se tiene): igual, con su imagen o nada.
  const want = String(c.want_id ?? '').trim().slice(0, 60)
  if (want && validImage(c.want_image) && c.want_image.length <= 200) {
    Object.assign(out, { want_id: want, want_image: c.want_image, want_info: String(c.want_info ?? '').trim().slice(0, 160) || null })
  }
  // Cuándo se consiguió y cuándo pasó a definitiva (para el historial). Solo si sigue en ese estado.
  out.obtained_at = out.obtained ? dateOr(c.obtained_at) : null
  out.final_at = out.final ? dateOr(c.final_at) : null
  return out
}

// Pone las fechas al cambiar de estado: la de antes si ya lo estaba, la que traiga (deshacer) o ahora.
// La base de datos hace lo mismo por su cuenta, así que esto solo adelanta lo que verá al recargar.
export function stamp(before, c) {
  const now = new Date().toISOString()
  const keep = (on, was, prev, own) => (!on ? null : was ? prev || own || now : own || now)
  return { ...c, obtained_at: keep(c.obtained, before?.obtained, before?.obtained_at, c.obtained_at), final_at: keep(c.final, before?.final, before?.final_at, c.final_at) }
}

// Historial mes a mes: cuántas casillas tenías conseguidas y definitivas al final de cada mes.
// Solo cuenta lo que tienes ahora; las cartas sin fecha (de antes de guardarse las fechas) van aparte.
export function history(slots, cards, today = new Date()) {
  const got = [], fin = []
  let undated = 0
  for (const s of slots) {
    const c = slotCard(s, cards)
    if (!c?.obtained) continue
    if (!c.obtained_at) { undated++; continue }
    got.push(c.obtained_at.slice(0, 7))
    if (c.final) fin.push((c.final_at || c.obtained_at).slice(0, 7))
  }
  if (!got.length) return { months: [], got: [], fin: [], undated }
  const months = []
  const end = today.toISOString().slice(0, 7)
  for (let [y, m] = [...got].sort()[0].split('-').map(Number); ; m++) {
    if (m > 12) { m = 1; y++ }
    const k = `${y}-${String(m).padStart(2, '0')}`
    months.push(k)
    if (k >= end || months.length > 600) break
  }
  const upTo = (list) => months.map((k) => list.filter((x) => x <= k).length)
  return { months, got: upTo(got), fin: upTo(fin), undated }
}

export const hasData = (c) => !!c && (c.obtained || c.change_sleeve || !!c.tcg_id || !!c.want_id || Object.keys(TEXT).some((k) => c[k]))

// Especies sin forma base (Burmy, Oricorio, Meowstic…): todas sus formas son alternativas.
const NO_BASE = new Set(ITEMS.filter((i) => i.form === 'Alternativa').map((i) => i.num))
for (const i of ITEMS) if (i.form === 'Normal') NO_BASE.delete(i.num)

// Una casilla es lo que hay que conseguir. Casi siempre es una carta del catálogo, pero con las
// formas alternativas desactivadas, en una especie sin forma base vale una carta de cualquiera de sus formas.
const slotCache = new Map()
export function slotsFor(prefs) {
  const key = OPTIONS.map((o) => (prefs[o] === false ? 0 : 1)).join('')
  if (slotCache.has(key)) return slotCache.get(key)
  const on = (o) => prefs[o] !== false
  const slots = [], merged = new Map()
  for (const i of ITEMS) {
    if (!on('alt') && NO_BASE.has(i.num) && i.form === 'Alternativa') {
      const s = merged.get(i.num)
      if (s) { s.items.push(i); continue }
      const slot = { id: `${i.num}-any`, gen: i.gen, num: i.num, form: 'Normal', species: i.name.split(' ')[0], items: [i] }
      merged.set(i.num, slot)
      slots.push(slot)
    } else if (i.needs.every(on)) {
      slots.push({ id: i.id, gen: i.gen, num: i.num, form: i.form, items: [i] })
    }
  }
  slotCache.set(key, slots)
  return slots
}

const RANK = { falta: 0, mejorable: 1, definitiva: 2 }
// La carta que se busca, si la casilla aún no tiene la definitiva.
export const wantOf = (card) => (card?.want_id && !card.final ? { id: card.want_id, image: card.want_image, info: card.want_info } : null)
// Tiene una mejorable y ya ha elegido la que la sustituirá: en el álbum y en la carpeta se alternan las dos.
export const upgradeOf = (card) => (stateOf(card) === MEJORABLE ? wantOf(card) : null)
const rank = (c) => RANK[stateOf(c)] + (wantOf(c) ? 0.5 : 0)
// La carta de la casilla: la de mejor estado; a igualdad, la que tenga elegida una carta que se busca y, si no, la primera forma.
export function pickItem(slot, cards) {
  let best = slot.items[0]
  for (const i of slot.items) if (rank(cards[i.id]) > rank(cards[best.id])) best = i
  return best
}
export const slotCard = (slot, cards) => cards[pickItem(slot, cards).id]
export const slotState = (slot, cards) => stateOf(slotCard(slot, cards))

// Carpeta física: formatos de página como columnas × filas.
export const BINDERS = ['2x2', '3x3', '4x2', '3x4', '4x3', '4x4']
export const binderSize = (key) => {
  const [cols, rows] = (BINDERS.includes(key) ? key : '3x3').split('x').map(Number)
  return { cols, rows, per: cols * rows }
}

// Reparte las casillas en páginas. Con genBreak, cada generación empieza en una página nueva
// y las fundas que sobran al final de la anterior quedan vacías (null).
export function binderPages(slots, per, genBreak = false) {
  const pages = []
  let page = []
  for (const s of slots) {
    if (page.length && (page.length === per || (genBreak && s.gen !== page[0].gen))) {
      while (page.length < per) page.push(null)
      pages.push(page)
      page = []
    }
    page.push(s)
  }
  if (page.length) { while (page.length < per) page.push(null); pages.push(page) }
  return pages
}

export function tally(slots, cards) {
  const t = { falta: 0, mejorable: 0, definitiva: 0, total: slots.length }
  for (const s of slots) t[slotState(s, cards)]++
  return t
}
