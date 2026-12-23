import { useEffect, useRef, useState } from 'react'
import options from './options.json' with { type: 'json' }
import { STATES, TEXT, emptyCard, imageOf, pickItem, stateOf, withState } from './model.js'
import { formName, nameOf, slotName, t } from './i18n.js'

const FIELDS = ['set_name', 'number', 'era', 'category', 'language', 'year', 'artist', 'annotation']

export default function Card({ slot, cards, close, save, canEdit }) {
  const ref = useRef()
  const from = pickItem(slot, cards).id
  const [id, setId] = useState(from)
  const [c, set] = useState(cards[from] || emptyCard(from))
  useEffect(() => { ref.current.showModal() }, [])
  const s = stateOf(c)
  const item = slot.items.find((i) => i.id === id)
  const many = slot.items.length > 1
  const img = imageOf(item)
  return (
    <dialog ref={ref} onClose={close} aria-labelledby="ficha-titulo">
      <form onSubmit={(e) => { e.preventDefault(); save({ ...c, item_id: id }, many ? from : null); ref.current.close() }}>
        <header className={s}>
          {img && <img className="art" src={img} alt="" width="160" height="160" />}
          <p>Nº {String(slot.num).padStart(4, '0')} · {t('card.gen', { g: slot.gen })}{item.form !== 'Normal' && ` · ${formName(item.form)}`}</p>
          <h2 id="ficha-titulo">{many ? slotName(slot) : nameOf(item)}</h2>
        </header>
        <fieldset disabled={!canEdit}>
          {many && (
            <label className="wide">{t('card.form')}
              <select id="f-form" value={id} onChange={(e) => setId(e.target.value)}>
                {slot.items.map((i) => <option key={i.id} value={i.id}>{nameOf(i)}</option>)}
              </select>
            </label>
          )}
          <div className="segments" role="group" aria-label={t('album.stateLabel')}>
            {STATES.map((k) => (
              <button type="button" key={k} className={k} aria-pressed={s === k} onClick={() => set({ ...c, ...withState(k) })}>{t(`state.${k}`)}</button>
            ))}
          </div>
          <div className="fields">
            {FIELDS.map((k) => (
              <label key={k}>{t(`f.${k}`)}
                <input id={`f-${k}`} value={c[k] || ''} maxLength={TEXT[k]} list={options[k] && `l-${k}`} inputMode={k === 'year' ? 'numeric' : undefined}
                  autoComplete="off" onChange={(e) => set({ ...c, [k]: e.target.value })} />
                {options[k] && <datalist id={`l-${k}`}>{options[k].map((o) => <option key={o} value={o} />)}</datalist>}
              </label>
            ))}
            <label className="wide">{t('card.notes')}
              <textarea id="f-notes" rows="3" value={c.notes || ''} maxLength={TEXT.notes} onChange={(e) => set({ ...c, notes: e.target.value })} />
            </label>
            <label className="check wide">
              <input id="f-sleeve" type="checkbox" checked={c.change_sleeve} onChange={(e) => set({ ...c, change_sleeve: e.target.checked })} />
              {t('card.sleeve')}
            </label>
          </div>
        </fieldset>
        <footer>
          <button type="button" className="ghost" onClick={() => ref.current.close()}>{t('cancel')}</button>
          <button className="primary" disabled={!canEdit}>{t('save')}</button>
        </footer>
      </form>
    </dialog>
  )
}
