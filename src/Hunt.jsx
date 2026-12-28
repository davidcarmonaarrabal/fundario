import { useDeferredValue, useMemo, useState } from 'react'
import { GENS, artOf, pickItem, slotCard, slotState } from './model.js'
import { formName, slotName, t } from './i18n.js'
import { matches, subtitle } from './Album.jsx'

const VIEWS = [['both', 'hunt.both'], ['falta', 'view.falta'], ['mejorable', 'view.mejorable']]

// Pendientes: solo lo que falta o se puede mejorar, en una lista compacta para llevar a la tienda.
// Sin onOpen ni onCycle (colección compartida) la lista es de solo lectura.
export default function Hunt({ slots, cards, onOpen, onCycle }) {
  const [q, setQ] = useState('')
  const [gen, setGen] = useState(0)
  const [view, setView] = useState('both')
  const [form, setForm] = useState('')
  const query = useDeferredValue(q.trim())
  const forms = useMemo(() => [...new Set(slots.map((s) => s.form))], [slots])

  const list = useMemo(() => slots.filter((s) => {
    const st = slotState(s, cards)
    return st !== 'definitiva' && (view === 'both' || st === view) &&
      (!gen || s.gen === gen) && (!form || s.form === form) && matches(s, query)
  }), [slots, cards, view, gen, form, query])

  return (
    <div className="hunt">
      <h1>{t('hunt.title')}</h1>
      <p className="soft">{t(onCycle ? 'hunt.lead' : 'hunt.leadShared')}</p>
      <div className="filters">
        <input id="buscar-pendientes" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('album.search')} aria-label={t('album.search')} />
        <select id="gen-pendientes" value={gen} onChange={(e) => setGen(Number(e.target.value))} aria-label={t('hunt.genLabel')}>
          <option value={0}>{t('hunt.allGens')}</option>
          {GENS.map((g) => <option key={g} value={g}>{t('album.gen', { g })}</option>)}
        </select>
        <select id="forma-pendientes" value={forms.includes(form) ? form : ''} onChange={(e) => setForm(e.target.value)} aria-label={t('album.formLabel')}>
          <option value="">{t('album.allForms')}</option>
          {forms.map((f) => <option key={f} value={f}>{formName(f)}</option>)}
        </select>
        <div className="chips" role="group" aria-label={t('album.stateLabel')}>
          {VIEWS.map(([v, k]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t(k)}</button>)}
        </div>
      </div>
      <p className="count" role="status">{t('hunt.count', { n: list.length })}</p>
      {list.length ? (
        <ul className="hunt-list">
          {list.map((s) => {
            const st = slotState(s, cards), card = slotCard(s, cards), name = slotName(s)
            const now = [card?.set_name, card?.language].filter(Boolean).join(' · ')
            const sub = subtitle(s, card, cards), img = artOf(pickItem(s, cards), card)
            return (
              <li key={s.id} className={st}>
                <Row className="row" onClick={onOpen && (() => onOpen(s.id))} aria-label={onOpen ? t('album.open', { name }) : undefined}>
                  <span className="thumb">{img && <img src={img} alt="" width="48" height="48" loading="lazy" decoding="async" crossOrigin={card?.tcg_image ? 'anonymous' : undefined} />}</span>
                  <span className="num">{String(s.num).padStart(4, '0')}</span>
                  <span className="who"><strong>{name}</strong>
                    <small>{[sub !== card?.set_name && sub, now && t('hunt.current', { what: now })].filter(Boolean).join(' · ')}</small>
                  </span>
                </Row>
                {onCycle
                  ? <button className="state" onClick={() => onCycle(s)} aria-label={t('album.cycle', { name, state: t(`state.${st}`) })}>{t(`state.${st}`)}</button>
                  : <span className="state">{t(`state.${st}`)}</span>}
              </li>
            )
          })}
        </ul>
      ) : <p className="empty">{t('hunt.done')}</p>}
    </div>
  )
}

const Row = ({ onClick, ...p }) => (onClick ? <button onClick={onClick} {...p} /> : <div {...p} />)
