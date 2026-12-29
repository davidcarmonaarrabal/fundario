import { useEffect, useRef, useState } from 'react'
import options from './options.json' with { type: 'json' }
import { ITEMS, STATES, TEXT, artOf, emptyCard, pickItem, stateOf, wantOf, withState } from './model.js'
import { formName, getLang, nameOf, slotName, t } from './i18n.js'
import namesJa from './names-ja.json' with { type: 'json' }
import { reducedMotion } from './motion.js'
import Viewer, { captionOf } from './Viewer.jsx'
import { SEARCH_LANGS, cardImage, details, imageLang, search, searchLang } from './tcgdex.js'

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
  const [finding, setFinding] = useState('') // Qué se está buscando: 'own' (la que tienes), 'want' (la que quieres) o nada
  const [viewing, setViewing] = useState('')
  const [moving, setMoving] = useState('') // Al conseguir la que buscabas: 'busy' o 'error'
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

  // La carta que se busca: su imagen y sus datos, aparte de la que ya se tiene.
  const want = wantOf(c)
  const wish = (d) => set((old) => ({ ...old, want_id: d.tcg_id, want_image: d.tcg_image, want_info: [d.set_name, d.number, d.artist].filter(Boolean).join(' · ') }))
  const unwish = { want_id: null, want_image: null, want_info: null }
  // Ya la tienes: pasa a ser la carta de la casilla, como definitiva y con sus datos en lugar de los de la anterior.
  const got = async () => {
    setMoving('busy')
    try {
      const d = await details(want.id, imageLang(want.image))
      set((old) => ({
        ...old, ...unwish, ...withState('definitiva'), tcg_id: want.id, tcg_image: want.image, category: d.rarity,
        ...Object.fromEntries(['set_name', 'number', 'artist', 'year', 'era', 'language'].map((k) => [k, d[k]])),
      }))
      setMoving('')
    } catch { setMoving('error') }
  }
  const finder = (kind, pick) => finding === kind && (
    <Finder key={kind} names={speciesOf(item)} lang={searchLang(c.language, getLang() === 'en' ? 'en' : 'es')} found={kind === 'want' ? 'want.results' : 'tcg.results'}
      pick={(d) => { pick(d); setFinding('') }} />
  )
  const toggle = (kind) => setFinding((f) => (f === kind ? '' : kind))
  const wantBox = s !== 'definitiva' && (
    <div className="tcg want">
      <h3>{t('want.title')}</h3>
      <div className="want-now">
        {want && s === 'mejorable' && img && <><img className={real ? '' : 'plain'} src={img} alt="" width="74" height="102" crossOrigin={real ? 'anonymous' : undefined} /><span className="want-to" aria-hidden="true">→</span></>}
        {want && <button type="button" onClick={() => setViewing('want')} aria-label={t('tcg.big')}><img src={cardImage(want.image)} alt="" width="74" height="102" crossOrigin="anonymous" /></button>}
        <p className={want ? '' : 'soft'}>{want ? want.info || want.id : t(s === 'falta' ? 'want.lead' : 'want.leadUp')}</p>
      </div>
      <div className="tcg-actions">
        {want && <button type="button" className="primary" disabled={moving === 'busy'} onClick={got}>{t(moving === 'busy' ? 'busy' : 'want.got')}</button>}
        <button type="button" className="ghost" onClick={() => toggle('want')} aria-expanded={finding === 'want'}>{t(want ? 'want.change' : 'want.pick')}</button>
        {want && <button type="button" className="ghost" onClick={() => set({ ...c, ...unwish })}>{t('want.remove')}</button>}
      </div>
      {moving === 'error' && <p className="error" role="alert">{t('tcg.error')}</p>}
      {finder('want', wish)}
    </div>
  )

  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === e.currentTarget) setTimeout(close, reducedMotion() ? 0 : 200) }} aria-labelledby="ficha-titulo">
      <form onSubmit={(e) => { e.preventDefault(); save({ ...c, item_id: id }, many ? from : null); ref.current.close() }}>
        <header className={s}>
          {img && (real
            ? <button type="button" className="art-link" onClick={() => setViewing('own')} aria-label={t('tcg.big')}><img className="art real" src={img} alt="" width="160" height="160" crossOrigin="anonymous" /></button>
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
          {s === 'falta' && wantBox}
          <div className="tcg">
            {c.tcg_id
              ? <p>{t('tcg.linked', { id: c.tcg_id })}</p>
              : <p className="soft">{t('tcg.lead')}</p>}
            <div className="tcg-actions">
              <button type="button" className="ghost" onClick={() => toggle('own')} aria-expanded={finding === 'own'}>
                {c.tcg_id ? t('tcg.change') : t('tcg.find')}
              </button>
              {c.tcg_id && <button type="button" className="ghost" onClick={() => set({ ...c, tcg_id: null, tcg_image: null })}>{t('tcg.unlink')}</button>}
            </div>
            {finder('own', link)}
          </div>
          {s === 'mejorable' && wantBox}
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
      {viewing && <Viewer list={[{ id, name: many ? slotName(slot) : nameOf(item), ...(viewing === 'want' ? { image: want.image, caption: want.info } : { image: c.tcg_image, caption: captionOf(c) }) }]} close={() => setViewing('')} />}
    </dialog>
  )
}

// Buscador de cartas de TCGdex dentro de la ficha. No es un <form> porque ya está dentro del de la ficha.
function Finder({ names, lang: lang0, found, pick }) {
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
      <p className="finder-note">{t('tcg.limits')}</p>
      <p className="soft" role="status">
        {state.status === 'loading' ? t('busy')
          : state.status === 'picking' ? t('tcg.picking')
            : state.status === 'empty' ? t('tcg.empty')
              : state.status === 'error' ? t('tcg.error')
                : state.status === 'ok' ? t(found, { n: state.list.length }) : ''}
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
