import { useEffect, useRef, useState } from 'react'
import options from './options.json' with { type: 'json' }
import { LABEL, TEXT, emptyCard, stateOf, withState } from './model.js'

const FIELDS = [['set_name', 'Set'], ['number', 'Numeración'], ['era', 'Era'], ['category', 'Categoría'], ['language', 'Idioma'], ['year', 'Año'], ['artist', 'Artista'], ['annotation', 'Anotación']]

export default function Card({ item, card, close, save, canEdit }) {
  const ref = useRef()
  const [c, set] = useState(card || emptyCard(item.id))
  useEffect(() => { ref.current.showModal() }, [])
  const s = stateOf(c)
  return (
    <dialog ref={ref} onClose={close} aria-labelledby="ficha-titulo">
      <form onSubmit={(e) => { e.preventDefault(); save(c); ref.current.close() }}>
        <header className={s}>
          <p>Nº {String(item.num).padStart(4, '0')} · Generación {item.gen}{item.form !== 'Normal' && ` · ${item.form}`}</p>
          <h2 id="ficha-titulo">{item.name}</h2>
        </header>
        <fieldset disabled={!canEdit}>
          <div className="segments" role="group" aria-label="Estado">
            {Object.entries(LABEL).map(([k, t]) => (
              <button type="button" key={k} className={k} aria-pressed={s === k} onClick={() => set({ ...c, ...withState(k) })}>{t}</button>
            ))}
          </div>
          <div className="fields">
            {FIELDS.map(([k, t]) => (
              <label key={k}>{t}
                <input id={`f-${k}`} value={c[k] || ''} maxLength={TEXT[k]} list={options[k] && `l-${k}`} inputMode={k === 'year' ? 'numeric' : undefined}
                  autoComplete="off" onChange={(e) => set({ ...c, [k]: e.target.value })} />
                {options[k] && <datalist id={`l-${k}`}>{options[k].map((o) => <option key={o} value={o} />)}</datalist>}
              </label>
            ))}
            <label className="wide">Notas
              <textarea id="f-notes" rows="3" value={c.notes || ''} maxLength={TEXT.notes} onChange={(e) => set({ ...c, notes: e.target.value })} />
            </label>
            <label className="check wide">
              <input id="f-sleeve" type="checkbox" checked={c.change_sleeve} onChange={(e) => set({ ...c, change_sleeve: e.target.checked })} />
              Hay que cambiarle la funda
            </label>
          </div>
        </fieldset>
        <footer>
          <button type="button" className="ghost" onClick={() => ref.current.close()}>Cancelar</button>
          <button className="primary" disabled={!canEdit}>Guardar</button>
        </footer>
      </form>
    </dialog>
  )
}
