import { memo, useDeferredValue, useMemo, useState } from 'react'
import { GENS, imageOf, norm, pickItem, slotCard, slotState, tally } from './model.js'
import { formName, nameOf, slotName, t } from './i18n.js'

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

export default function Album({ slots, cards, lang, onOpen, onCycle }) {
  const [q, setQ] = useState('')
  const [gen, setGen] = useState(1)
  const [view, setView] = useState('todas')
  const [form, setForm] = useState('')
  const query = useDeferredValue(q.trim())
  const forms = useMemo(() => [...new Set(slots.map((s) => s.form))], [slots])

  const groups = useMemo(() => {
    const list = slots.filter((s) => (query ? matches(s, query) : !gen || s.gen === gen) &&
      (!form || s.form === form) && isView(view, s, cards))
    return GENS.map((g) => [g, list.filter((s) => s.gen === g)]).filter(([, l]) => l.length)
  }, [slots, query, gen, view, form, cards])
  const count = groups.reduce((a, [, l]) => a + l.length, 0)
  const totals = useMemo(() => Object.fromEntries([0, ...GENS].map((g) => [g, tally(g ? slots.filter((s) => s.gen === g) : slots, cards)])), [slots, cards])

  return (
    <div className="album">
      <aside aria-label={t('album.gens')}>
        {[0, ...GENS].map((g) => {
          const tt = totals[g], have = tt.mejorable + tt.definitiva
          return (
            <button key={g} className="gen" aria-pressed={!query && gen === g} onClick={() => { setGen(g); setQ('') }}>
              <span>{g ? t('album.gen', { g }) : t('album.all')}</span><b>{have}<small>/{tt.total}</small></b>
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
          <div className="chips" role="group" aria-label={t('album.stateLabel')}>
            {VIEWS.map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t(`view.${v}`)}</button>)}
          </div>
        </div>
        {groups.map(([g, list]) => (
          <section key={g} className="page">
            <h2>{t('album.gen', { g })} <small>{list.length === 1 ? t('album.card') : t('album.cards', { n: list.length })}</small></h2>
            <ul className="pockets">
              {list.map((s) => {
                const card = slotCard(s, cards)
                return <Pocket key={s.id} slot={s} state={slotState(s, cards)} sub={subtitle(s, card, cards)} sleeve={isView('funda', s, cards)} img={imageOf(pickItem(s, cards))}
                  lang={lang} onOpen={onOpen} onCycle={onCycle} />
              })}
            </ul>
          </section>
        ))}
        {!count && (
          <div className="empty">
            <p>{query ? t('album.noQuery', { q: query }) : t('album.none')}</p>
            <button className="ghost" onClick={() => { setQ(''); setView('todas'); setForm('') }}>{t('album.clear')}</button>
          </div>
        )}
      </section>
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

const Pocket = memo(function Pocket({ slot, state, sub, sleeve, img, onOpen, onCycle }) {
  const name = slotName(slot), label = t(`state.${state}`)
  return (
    <li className={`pocket ${state}`}>
      <button className="face" onClick={() => onOpen(slot.id)} aria-label={t('album.open', { name })}>
        <span className="num">{String(slot.num).padStart(4, '0')}</span>
        {img && <img className="art" src={img} alt="" width="160" height="160" loading="lazy" decoding="async" />}
        <strong>{name}</strong>
        <span className="set">{sub}</span>
      </button>
      <button className="state" onClick={() => onCycle(slot)} aria-label={t('album.cycle', { name, state: label })}>{label}</button>
      {sleeve && <span className="flag">{t('flag.sleeve')}</span>}
    </li>
  )
})
