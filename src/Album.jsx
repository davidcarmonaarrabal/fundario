import { memo, useDeferredValue, useMemo, useState } from 'react'
import { FORMS, GENS, ITEMS, LABEL, norm, stateOf, tally } from './model.js'

const KEYS = ITEMS.map((i) => norm(i.name))
const VIEWS = [['todas', 'Todas'], ['falta', 'Me faltan'], ['mejorable', 'Mejorables'], ['definitiva', 'Definitivas'], ['funda', 'Cambiar funda']]

export default function Album({ cards, onOpen, onCycle }) {
  const [q, setQ] = useState('')
  const [gen, setGen] = useState(1)
  const [view, setView] = useState('todas')
  const [form, setForm] = useState('')
  const query = useDeferredValue(q.trim())

  const groups = useMemo(() => {
    const n = norm(query), num = /^\d+$/.test(query) ? Number(query) : null
    const list = ITEMS.filter((i, k) =>
      (query ? (num !== null ? i.num === num : n && KEYS[k].includes(n)) : !gen || i.gen === gen) &&
      (!form || i.form === form) &&
      (view === 'todas' || (view === 'funda' ? cards[i.id]?.change_sleeve : stateOf(cards[i.id]) === view)))
    return GENS.map((g) => [g, list.filter((i) => i.gen === g)]).filter(([, l]) => l.length)
  }, [query, gen, view, form, cards])
  const count = groups.reduce((a, [, l]) => a + l.length, 0)
  const totals = useMemo(() => Object.fromEntries([0, ...GENS].map((g) => [g, tally(g ? ITEMS.filter((i) => i.gen === g) : ITEMS, cards)])), [cards])

  return (
    <div className="album">
      <aside aria-label="Generaciones">
        {[0, ...GENS].map((g) => {
          const t = totals[g], have = t.mejorable + t.definitiva
          return (
            <button key={g} className="gen" aria-pressed={!query && gen === g} onClick={() => { setGen(g); setQ('') }}>
              <span>{g ? `Generación ${g}` : 'Todo el álbum'}</span><b>{have}<small>/{t.total}</small></b>
              <Meter t={t} />
            </button>
          )
        })}
      </aside>
      <section>
        <div className="filters">
          <input id="buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre o número" aria-label="Buscar por nombre o número" />
          <select id="forma" value={form} onChange={(e) => setForm(e.target.value)} aria-label="Forma">
            <option value="">Todas las formas</option>
            {FORMS.map((f) => <option key={f}>{f}</option>)}
          </select>
          <div className="chips" role="group" aria-label="Estado">
            {VIEWS.map(([v, t]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}
          </div>
        </div>
        {groups.map(([g, list]) => (
          <section key={g} className="page">
            <h2>Generación {g} <small>{list.length} {list.length === 1 ? 'carta' : 'cartas'}</small></h2>
            <ul className="pockets">
              {list.map((i) => <Pocket key={i.id} item={i} card={cards[i.id]} onOpen={onOpen} onCycle={onCycle} />)}
            </ul>
          </section>
        ))}
        {!count && (
          <div className="empty">
            <p>{query ? `No hay nada con «${query}» y estos filtros.` : 'No hay cartas con estos filtros.'}</p>
            <button className="ghost" onClick={() => { setQ(''); setView('todas'); setForm('') }}>Quitar filtros</button>
          </div>
        )}
      </section>
    </div>
  )
}

export const Meter = ({ t }) => (
  <span className="meter" aria-hidden="true">
    <i className="definitiva" style={{ width: `${(t.definitiva / t.total) * 100}%` }} />
    <i className="mejorable" style={{ width: `${(t.mejorable / t.total) * 100}%` }} />
  </span>
)

const Pocket = memo(function Pocket({ item, card, onOpen, onCycle }) {
  const s = stateOf(card)
  return (
    <li className={`pocket ${s}`}>
      <button className="face" onClick={() => onOpen(item.id)} aria-label={`Abrir la ficha de ${item.name}`}>
        <span className="num">{String(item.num).padStart(4, '0')}</span>
        <strong>{item.name}</strong>
        <span className="set">{card?.set_name || (item.form !== 'Normal' ? item.form : '')}</span>
      </button>
      <button className="state" onClick={() => onCycle(item)} aria-label={`${item.name}: ${LABEL[s]}. Cambiar estado`}>{LABEL[s]}</button>
      {card?.change_sleeve && <span className="flag">Cambiar funda</span>}
    </li>
  )
})
