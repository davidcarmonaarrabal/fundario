import { useEffect, useRef, useState } from 'react'
import options from './options.json' with { type: 'json' }
import { ITEMS, STATES, TEXT, artOf, emptyCard, pickItem, stateOf, withState } from './model.js'
import { formName, getLang, nameOf, slotName, t } from './i18n.js'
import namesJa from './names-ja.json' with { type: 'json' }
import { reducedMotion } from './motion.js'
import Viewer, { captionOf } from './Viewer.jsx'
import { SEARCH_LANGS, cardImage, details, search, searchLang } from './tcgdex.js'

const FIELDS = ['set_name', 'number', 'era', 'category', 'language', 'year', 'artist', 'annotation']

// Lo que se busca por defecto: el nombre de la especie, sin forma ni sexo («Charizard», «Burmy», «Nidoran»),
// en cada idioma de búsqueda. En japonés, TCGdex solo encuentra las cartas por su nombre japonés.
function speciesOf(item) {
  const base = ITEMS.find((i) => i.num === item.num && i.form === 'Normal')
  const clean = (n) => String(n || '').replace(/[♀♂]/g, '').trim()
  const es = clean(base ? base.name : item.name.split(' ')[0])
  return { es, en: clean(base?.en) || es, ja: clean(namesJa[item.num - 1]) || es }
}

export default function Card({ slot, cards, close, save, canEdit }) {
  const ref = useRef()
  const from = pickItem(slot, cards).id
  const [id, setId] = useState(from)
  const [c, set] = useState(cards[from] || emptyCard(from))
  const [finding, setFinding] = useState(false)
  const [viewing, setViewing] = useState(false)
  useEffect(() => { ref.current.showModal() }, [])
  const s = stateOf(c)
  const item = slot.items.find((i) => i.id === id)
  const many = slot.items.length > 1
  const img = artOf(item, c)
  const real = cardImage(c.tcg_image, 'high')

  // Al elegir una carta: se enlaza y se rellenan sus datos. El idioma y la categoría solo si estaban vacíos
  // (tu carta puede ser coreana o francesa aunque la imagen sea de la edición japonesa o inglesa), y si
  // figuraba como que falta, pasa a conseguida (si la has enlazado, la tienes).
  const link = (d) => set((old) => ({
    ...old, tcg_id: d.tcg_id, tcg_image: d.tcg_image,
    ...Object.fromEntries(['set_name', 'number', 'artist', 'year', 'era'].filter((k) => d[k]).map((k) => [k, d[k]])),
    language: old.language || d.language,
    category: old.category || d.rarity,
    ...(stateOf(old) === 'falta' ? withState('mejorable') : {}),
  }))

  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === e.currentTarget) setTimeout(close, reducedMotion() ? 0 : 200) }} aria-labelledby="ficha-titulo">
      <form onSubmit={(e) => { e.preventDefault(); save({ ...c, item_id: id }, many ? from : null); ref.current.close() }}>
        <header className={s}>
          {img && (real
            ? <button type="button" className="art-link" onClick={() => setViewing(true)} aria-label={t('tcg.big')}><img className="art real" src={img} alt="" width="160" height="160" crossOrigin="anonymous" /></button>
            : <img className="art" src={img} alt="" width="160" height="160" />)}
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
          <div className="tcg">
            {c.tcg_id
              ? <p>{t('tcg.linked', { id: c.tcg_id })}</p>
              : <p className="soft">{t('tcg.lead')}</p>}
            <div className="tcg-actions">
              <button type="button" className="ghost" onClick={() => setFinding((f) => !f)} aria-expanded={finding}>
                {c.tcg_id ? t('tcg.change') : t('tcg.find')}
              </button>
              {c.tcg_id && <button type="button" className="ghost" onClick={() => set({ ...c, tcg_id: null, tcg_image: null })}>{t('tcg.unlink')}</button>}
            </div>
            {finding && <Finder names={speciesOf(item)} lang={searchLang(c.language, getLang() === 'en' ? 'en' : 'es')}
              pick={(d) => { link(d); setFinding(false) }} />}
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
      {viewing && <Viewer list={[{ id, name: many ? slotName(slot) : nameOf(item), image: c.tcg_image, caption: captionOf(c) }]} close={() => setViewing(false)} />}
    </dialog>
  )
}

// Buscador de cartas de TCGdex dentro de la ficha. No es un <form> porque ya está dentro del de la ficha.
function Finder({ names, lang: lang0, pick }) {
  const [q, setQ] = useState(names[lang0])
  const [lang, setLang] = useState(lang0)
  const [state, setState] = useState({ status: 'idle', list: [] })
  const ctrl = useRef()

  const run = async (query = q, code = lang) => {
    ctrl.current?.abort()
    const ac = (ctrl.current = new AbortController())
    setState({ status: 'loading', list: [] })
    try {
      const list = await search(query, code, ac.signal)
      setState({ status: list.length ? 'ok' : 'empty', list })
    } catch (e) {
      if (e.name !== 'AbortError') setState({ status: 'error', list: [] })
    }
  }
  const choose = async (card) => {
    ctrl.current?.abort()
    const ac = (ctrl.current = new AbortController())
    setState((st) => ({ ...st, status: 'picking', picking: card.id }))
    try { pick(await details(card.id, lang, ac.signal)) } catch (e) {
      if (e.name !== 'AbortError') setState((st) => ({ ...st, status: 'error' }))
    }
  }
  // Al abrir el buscador ya se lanza la búsqueda del nombre de la especie.
  useEffect(() => { run(); return () => ctrl.current?.abort() }, [])

  return (
    <div className="finder">
      <div className="finder-bar">
        <input id="tcg-buscar" type="search" value={q} aria-label={t('tcg.query')} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run() } }} />
        <select id="tcg-idioma" value={lang} aria-label={t('f.language')} onChange={(e) => { const code = e.target.value; setLang(code); setQ(names[code]); run(names[code], code) }}>
          {SEARCH_LANGS.map((code) => <option key={code} value={code}>{t(`lang.${code}`)}</option>)}
        </select>
        <button type="button" className="ghost" onClick={() => run()}>{t('tcg.search')}</button>
      </div>
      <p className="soft" role="status">
        {state.status === 'loading' ? t('busy')
          : state.status === 'picking' ? t('tcg.picking')
            : state.status === 'empty' ? t('tcg.empty')
              : state.status === 'error' ? t('tcg.error')
                : state.status === 'ok' ? t('tcg.results', { n: state.list.length }) : ''}
      </p>
      {state.list.length > 0 && (
        <ul className="finder-grid">
          {state.list.map((card) => (
            <li key={card.id}>
              <button type="button" onClick={() => choose(card)} disabled={state.status === 'picking'} aria-busy={state.picking === card.id}
                aria-label={t('tcg.pick', { name: card.name, id: card.id })}>
                <img src={cardImage(card.image)} alt="" width="245" height="337" loading="lazy" decoding="async" crossOrigin="anonymous" />
                <small>{card.name} · {card.id}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="credit">{t('tcg.credit')}</p>
    </div>
  )
}
