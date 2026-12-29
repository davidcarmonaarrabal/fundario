import { memo, useCallback, useDeferredValue, useMemo, useState } from 'react'
import { GENS, STATES, artOf, norm, pickItem, slotCard, slotState, tally, upgradeOf } from './model.js'
import { formName, nameOf, slotName, t } from './i18n.js'
import { useSleeved } from './motion.js'
import { cardImage } from './tcgdex.js'

const VIEWS = ['todas', 'falta', 'mejorable', 'definitiva', 'funda']

// Texto con el que se busca una casilla: sus nombres en los dos idiomas.
const keyOf = (s) => s.items.map((i) => norm(i.name) + '|' + norm(i.en)).join('|')
export const matches = (s, query) => {
  if (!query) return true
  if (/^\d+$/.test(query)) return s.num === Number(query)
  const n = norm(query)
  return !!n && keyOf(s).includes(n)
}
export const isView = (view, s, cards) => view === 'todas' ||
  (view === 'funda' ? s.items.some((i) => cards[i.id]?.change_sleeve) : slotState(s, cards) === view)

// Formas de agrupar el álbum: por generación o por un dato de la ficha.
export const GROUPINGS = ['gen', 'artist', 'year', 'era', 'set_name', 'category', 'language']
const NONE = '\u2205'

// Agrupa por un dato de la ficha. Solo entran las cartas conseguidas; las que no tienen el dato van al final.
function byField(slots, cards, field) {
  const map = new Map()
  for (const s of slots) {
    if (slotState(s, cards) === 'falta') continue
    const v = String(slotCard(s, cards)?.[field] ?? '').trim()
    const key = v ? v.toLocaleLowerCase() : NONE
    if (!map.has(key)) map.set(key, { key, label: v, slots: [] })
    map.get(key).slots.push(s)
  }
  const none = map.get(NONE)
  map.delete(NONE)
  const list = [...map.values()].sort(field === 'year'
    ? (a, b) => b.label.localeCompare(a.label, undefined, { numeric: true })
    : (a, b) => b.slots.length - a.slots.length || a.label.localeCompare(b.label))
  if (none) list.push({ ...none, label: t('album.without', { field: t(`f.${field}`).toLowerCase() }) })
  return list
}

export default function Album({ slots, cards, lang, onOpen, onCycle, onBulk }) {
  const [q, setQ] = useState('')
  const [by, setBy] = useState('gen')
  const [gen, setGen] = useState(1)
  const [pick, setPick] = useState('')
  const [view, setView] = useState('todas')
  const [form, setForm] = useState('')
  // Selección de varias cartas para marcarlas de una vez (por ejemplo, al comprar un lote).
  const [picked, setPicked] = useState(null) // null: sin seleccionar; Set de casillas: seleccionando
  const toggle = useCallback((id) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n }), [])
  const query = useDeferredValue(q.trim())
  const forms = useMemo(() => [...new Set(slots.map((s) => s.form))], [slots])

  // Grupos del panel lateral: [clave, título, casillas]. La clave vacía es «todo».
  const side = useMemo(() => by === 'gen'
    ? [[0, t('album.all'), slots], ...GENS.map((g) => [g, t('album.gen', { g }), slots.filter((s) => s.gen === g)])]
    : [['', t('album.allValues'), null], ...byField(slots, cards, by).map((g) => [g.key, g.label, g.slots])],
  [by, slots, cards, lang])
  const selected = by === 'gen' ? gen : (side.some(([k]) => k === pick) ? pick : '')

  const groups = useMemo(() => {
    const keep = (s) => matches(s, query) && (!form || s.form === form) && isView(view, s, cards)
    const shown = side.slice(1).filter(([k]) => query || !selected || k === selected)
    return shown.map(([k, label, list]) => [k, label, list.filter(keep)]).filter(([, , l]) => l.length)
  }, [side, selected, query, view, form, cards])
  const count = groups.reduce((a, [, , l]) => a + l.length, 0)
  const owned = by === 'gen' ? null : side.slice(1).reduce((a, [, , l]) => a + l.length, 0)

  const shownSlots = groups.flatMap(([, , l]) => l)
  const apply = (patch) => { onBulk(slots.filter((s) => picked.has(s.id)), patch); setPicked(null) }
  const choose = (k) => { if (by === 'gen') setGen(k); else setPick(k); setQ('') }
  return (
    <div className="album">
      <aside aria-label={t(`by.${by}`)}>
        {side.map(([k, label, list]) => {
          const tt = tally(list || side.slice(1).flatMap(([, , l]) => l), cards), have = tt.mejorable + tt.definitiva
          return (
            <button key={k} className="gen" aria-pressed={!query && selected === k} onClick={() => choose(k)}>
              <span title={label}>{label}</span>
              {by === 'gen' ? <b>{have}<small>/{tt.total}</small></b> : <b>{tt.total}</b>}
              <Meter t={tt} />
            </button>
          )
        })}
      </aside>
      <section>
        <div className="filters">
          <input id="buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('album.search')} aria-label={t('album.search')} />
          <select id="forma" value={forms.includes(form) ? form : ''} onChange={(e) => setForm(e.target.value)} aria-label={t('album.formLabel')}>
            <option value="">{t('album.allForms')}</option>
            {forms.map((f) => <option key={f} value={f}>{formName(f)}</option>)}
          </select>
          <div className="chips by" role="group" aria-label={t('album.by')}>
            <span aria-hidden="true">{t('album.by')}</span>
            {GROUPINGS.map((g) => <button key={g} aria-pressed={by === g} onClick={() => { setBy(g); setPick(''); if (g !== 'gen' && view === 'falta') setView('todas') }}>{t(`by.${g}`)}</button>)}
          </div>
          <div className="chips" role="group" aria-label={t('album.stateLabel')}>
            <button className="pick-toggle" aria-pressed={!!picked} onClick={() => setPicked((p) => (p ? null : new Set()))}>{t('album.pick')}</button>
            {VIEWS.filter((v) => by === 'gen' || v !== 'falta').map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t(`view.${v}`)}</button>)}
          </div>
        </div>
        {groups.map(([k, label, list]) => (
          <section key={k} className="page">
            <h2>{label} <small>{list.length === 1 ? t('album.card') : t('album.cards', { n: list.length })}</small></h2>
            <ul className="pockets">
              {list.map((s) => {
                const card = slotCard(s, cards), want = upgradeOf(card)
                return <Pocket key={s.id} slot={s} state={slotState(s, cards)} sub={subtitle(s, card, cards)} sleeve={isView('funda', s, cards)} img={artOf(pickItem(s, cards), card)} real={!!card?.tcg_image}
                  want={cardImage(want?.image)} wantInfo={want && (want.info || want.id)}
                  lang={lang} onOpen={picked ? toggle : onOpen} onCycle={onCycle} picking={!!picked} chosen={!!picked?.has(s.id)} />
              })}
            </ul>
          </section>
        ))}
        {!count && (
          <div className="empty">
            <p>{owned === 0 ? t('album.noOwned') : query ? t('album.noQuery', { q: query }) : t('album.none')}</p>
            {owned !== 0 && <button className="ghost" onClick={() => { setQ(''); setView('todas'); setForm('') }}>{t('album.clear')}</button>}
          </div>
        )}
      </section>
      {picked && (
        <div className="pick-bar" role="region" aria-label={t('album.pickBar')}>
          <p aria-live="polite"><b>{picked.size}</b> {picked.size === 1 ? t('album.pickedOne') : t('album.picked')}</p>
          <button className="ghost" onClick={() => setPicked((p) => new Set([...p, ...shownSlots.map((s) => s.id)]))}>{t('album.pickAll', { n: shownSlots.length })}</button>
          <div className="pick-actions" role="group" aria-label={t('album.markAs')}>
            {STATES.map((s) => <button key={s} className={`mark-${s}`} disabled={!picked.size} onClick={() => apply({ state: s })}>{t(`state.${s}`)}</button>)}
            <button className="mark-sleeve" disabled={!picked.size} onClick={() => apply({ change_sleeve: true })}>{t('flag.sleeve')}</button>
          </div>
          <button className="ghost" onClick={() => setPicked(null)}>{t('cancel')}</button>
        </div>
      )}
    </div>
  )
}

export const Meter = ({ t }) => (
  <span className="meter" aria-hidden="true">
    <i className="definitiva" style={{ width: `${t.total ? (t.definitiva / t.total) * 100 : 0}%` }} />
    <i className="mejorable" style={{ width: `${t.total ? (t.mejorable / t.total) * 100 : 0}%` }} />
  </span>
)

// Debajo del nombre: el set de la carta o, si no hay, la forma.
export const subtitle = (slot, card, cards) => {
  if (card?.set_name) return card.set_name
  if (slot.items.length > 1) return card ? nameOf(pickItem(slot, cards)) : t('album.anyForm')
  return slot.form !== 'Normal' ? formName(slot.form) : ''
}

// La carta que se busca, encima de la que se tiene: aparece y desaparece poco a poco (sin animaciones, en pequeño en la esquina).
export const WantArt = ({ src, className, theirs }) => (
  <>
    <img className={`${className} want-art`} src={src} alt="" loading="lazy" decoding="async" crossOrigin="anonymous" />
    <span className="want-tag" aria-hidden="true">{t(theirs ? 'want.tagTheirs' : 'want.tag')}</span>
  </>
)

const Pocket = memo(function Pocket({ slot, state, sub, sleeve, img, real, want, wantInfo, onOpen, onCycle, picking, chosen }) {
  const name = slotName(slot), label = t(`state.${state}`), fx = useSleeved(state)
  return (
    <li className={`pocket ${state}${fx}${want ? ' upgrade' : ''}${chosen ? ' chosen' : ''}`}>
      <button className="face" onClick={() => onOpen(slot.id)} aria-label={picking ? t('album.pickOne', { name }) : t('album.open', { name }) + (want ? `. ${t('want.mine', { what: wantInfo })}` : '')} aria-pressed={picking ? chosen : undefined}>
        <span className="num">{String(slot.num).padStart(4, '0')}</span>
        {img && <img className={real ? 'art real' : 'art'} src={img} alt="" width="160" height="160" loading="lazy" decoding="async" crossOrigin={real ? 'anonymous' : undefined} />}
        {want && <WantArt src={want} className="art real" />}
        <strong>{name}</strong>
        <span className="set">{sub}</span>
      </button>
      {picking && <span className="tick" aria-hidden="true" />}
      <button className="state" disabled={picking} onClick={() => onCycle(slot)} aria-label={t('album.cycle', { name, state: label })}>{label}</button>
      {sleeve && <span className="flag">{t('flag.sleeve')}</span>}
    </li>
  )
})
