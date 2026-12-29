import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { BINDERS, GENS, binderPages, binderSize, imageOf, pickItem, stateOf, upgradeOf } from './model.js'
import { cardImage } from './tcgdex.js'
import { slotName, t } from './i18n.js'
import { WantArt, matches } from './Album.jsx'
import { useSleeved } from './motion.js'
import Viewer, { captionOf } from './Viewer.jsx'
import Logo from './Logo.jsx'

const PREVIEW = import.meta.env.MODE === 'preview'

const AT = 'fundario:carpeta-pagina'
const remembered = () => { try { return Number(sessionStorage.getItem(AT)) || 0 } catch { return 0 } }
const remember = (n) => { try { sessionStorage.setItem(AT, String(n)) } catch { /* bloqueado */ } }

// En pantallas anchas se ven dos páginas a la vez, como una carpeta abierta.
function useWide() {
  const q = '(min-width: 900px)'
  const [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q), f = () => setWide(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return wide
}

// Carpeta: el álbum tal como queda en una carpeta de verdad, página a página.
// readOnly: colección compartida; las fundas sin carta enlazada no se pueden abrir.
export default function Binder({ slots, cards, prefs, changePrefs, onOpen, readOnly }) {
  const { cols, rows, per } = binderSize(prefs.binder)
  const pages = useMemo(() => binderPages(slots, per, prefs.binderGen), [slots, per, prefs.binderGen])
  const wide = useWide()
  const [at, setAt] = useState(remembered)
  const [q, setQ] = useState('')
  const [miss, setMiss] = useState('')
  const [dir, setDir] = useState('jump') // hacia dónde se pasa la página, para la animación
  const [snap, setSnap] = useState('') // '' | busy | saved | shared | error
  const [viewing, setViewing] = useState(null) // posición en la galería de la carta que se ve en grande
  const last = pages.length - 1
  // Las cartas enlazadas con TCGdex, en el orden de la carpeta, para verlas en grande una tras otra.
  const gallery = useMemo(() => pages.flat().flatMap((s) => {
    const card = s && cards[pickItem(s, cards).id]
    return card?.tcg_image ? [{ id: s.id, name: slotName(s), image: card.tcg_image, caption: captionOf(card) }] : []
  }), [pages, cards])
  const view = (slotId) => {
    const n = gallery.findIndex((g) => g.id === slotId)
    if (n >= 0) setViewing(n)
    else if (!readOnly) onOpen(slotId)
  }
  const page = Math.min(at, last)

  // Como en una carpeta real, la primera página va a la derecha y la izquierda es la tapa.
  // Pliego n: páginas 2n-1 y 2n.
  const spread = Math.floor((page + 1) / 2)
  const shown = wide ? [2 * spread - 1, 2 * spread] : [page]
  const go = (n, d = 'jump') => { const p = Math.max(0, Math.min(last, n)); setDir(d); setAt(p); remember(p) }
  const firstOf = (sp) => (sp <= 0 ? 0 : 2 * sp - 1)
  const step = (d) => go(wide ? firstOf(spread + d) : page + d, d > 0 ? 'next' : 'prev')
  const atStart = wide ? spread === 0 : page === 0
  const atEnd = wide ? 2 * spread >= last : page === last

  const stepRef = useRef(step)
  stepRef.current = step
  useEffect(() => {
    const f = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return
      if (e.key === 'ArrowRight') stepRef.current(1)
      else if (e.key === 'ArrowLeft') stepRef.current(-1)
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  // Deslizar el dedo pasa de página.
  const touch = useRef(null)
  const onPointerDown = (e) => { if (e.pointerType === 'touch') touch.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e) => {
    const s = touch.current
    touch.current = null
    if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
  }

  const pageOf = (pred) => pages.findIndex((p) => p.some((s) => s && pred(s)))
  const find = (e) => {
    e.preventDefault()
    const query = q.trim()
    if (!query) return
    const p = pageOf((s) => matches(s, query))
    if (p < 0) { setMiss(t('binder.notFound', { q: query })); return }
    setMiss('')
    go(p)
  }
  // Al cambiar el formato se sigue viendo la misma carta.
  const relayout = (patch) => {
    const first = pages[page]?.find(Boolean)
    const next = { ...prefs, ...patch }
    changePrefs(patch)
    const np = binderPages(slots, binderSize(next.binder).per, next.binderGen)
    go(first ? np.findIndex((p) => p.includes(first)) : 0)
  }
  const saveImage = async () => {
    setSnap('busy')
    try {
      const { snapshot, shareOrSave } = await import('./snapshot.js')
      const list = shown.filter((p) => p >= 0 && p <= last).map((p) => ({ n: p, slots: pages[p] }))
      const blob = await snapshot({ pages: list, cards, cols, rows })
      const r = await shareOrSave(blob, t('snap.file', { p: list.map((p) => p.n + 1).join('-') }))
      setSnap(r === 'cancelled' ? '' : r)
    } catch { setSnap('error') }
  }
  const label = shown.filter((p) => p >= 0 && p <= last).map((p) => p + 1).join('–')

  return (
    <div className="binder">
      <div className="binder-tools">
        <div className="chips" role="group" aria-label={t('binder.layout')}>
          <span aria-hidden="true">{t('binder.layout')}</span>
          {BINDERS.map((b) => {
            const { cols: c, rows: r, per: n } = binderSize(b)
            return (
              <button key={b} aria-pressed={prefs.binder === b} onClick={() => relayout({ binder: b })}
                aria-label={t('binder.size', { c, r, n })} title={t('binder.size', { c, r, n })}>
                <Mini c={c} r={r} />{c}×{r}
              </button>
            )
          })}
        </div>
        <form className="binder-find" onSubmit={find} role="search">
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMiss('') }} placeholder={t('binder.find')} aria-label={t('binder.find')} />
          <select value="" onChange={(e) => go(pageOf((s) => s.gen === Number(e.target.value)))} aria-label={t('binder.toGen')}>
            <option value="">{t('binder.genShort')}</option>
            {GENS.map((g) => <option key={g} value={g}>{t('album.gen', { g })}</option>)}
          </select>
        </form>
        <label className="check binder-gen">
          <input type="checkbox" checked={!!prefs.binderGen} onChange={(e) => relayout({ binderGen: e.target.checked })} />
          <span>{t('binder.genBreak')}</span>
        </label>
        <button className="ghost binder-gallery" disabled={!gallery.length} onClick={() => {
          // Empieza por la primera carta enlazada de la página que estás viendo, o de las siguientes.
          const ids = new Set(pages.slice(Math.max(0, shown[0])).flat().filter(Boolean).map((s) => s.id))
          setViewing(Math.max(0, gallery.findIndex((g) => ids.has(g.id))))
        }}>{t(readOnly ? 'binder.galleryShared' : 'binder.gallery', { n: gallery.length })}</button>
        {!PREVIEW && <button className="ghost binder-snap" onClick={saveImage} disabled={snap === 'busy'}>{t(snap === 'busy' ? 'snap.busy' : 'snap.save')}</button>}
        {miss && <p className="error" role="alert">{miss}</p>}
        {(snap === 'saved' || snap === 'shared' || snap === 'error') && <p className={snap === 'error' ? 'error' : 'ok'} role="status">{t(`snap.${snap}`)}</p>}
      </div>

      <div className="spread" data-dir={dir} style={{ '--cols': cols, '--rows': rows, '--ratio': (cols * 63) / (rows * 88), '--pages': shown.length }}
        onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { touch.current = null }}>
        {shown.map((p, i) => p < 0 || p > last
          ? <div key={`c${i}`} className="sheet cover" aria-hidden="true"><Logo /><span>Fundario</span></div>
          : <Sheet key={p} n={p} slots={pages[p]} cards={cards} onOpen={view} readOnly={readOnly} side={wide ? (i ? 'right' : 'left') : 'single'} />)}
      </div>

      <nav className="turn" aria-label={t('binder.pages')}>
        <button className="ghost" onClick={() => step(-1)} disabled={atStart} aria-label={t('binder.prev')}>‹</button>
        <input type="range" min="0" max={last} value={page} onChange={(e) => go(Number(e.target.value))}
          aria-label={t('binder.page')} aria-valuetext={t('binder.of', { p: label, n: pages.length })} />
        <span aria-live="polite">{t('binder.of', { p: label, n: pages.length })}</span>
        <button className="ghost" onClick={() => step(1)} disabled={atEnd} aria-label={t('binder.next')}>›</button>
      </nav>
      {viewing !== null && <Viewer list={gallery} start={viewing} close={() => setViewing(null)} onEdit={readOnly ? undefined : onOpen} />}
    </div>
  )
}

// Dibujo del formato en los botones.
const Mini = ({ c, r }) => (
  <svg viewBox={`0 0 ${c * 4} ${r * 5}`} width={c * 4} height={r * 5} aria-hidden="true">
    {Array.from({ length: c * r }, (_, i) => <rect key={i} x={(i % c) * 4 + 0.5} y={Math.floor(i / c) * 5 + 0.5} width="3" height="4" rx="0.6" />)}
  </svg>
)

function Sheet({ n, slots, cards, onOpen, side, readOnly }) {
  const have = slots.filter((s) => s && stateOf(cards[pickItem(s, cards).id]) !== 'falta').length
  const total = slots.filter(Boolean).length
  return (
    <section className={`sheet ${side}`} aria-label={t('binder.pageN', { n: n + 1 })}>
      <ul className="sleeves">
        {slots.map((s, i) => <Sleeve key={s?.id || `v${i}`} slot={s} card={s && cards[pickItem(s, cards).id]} item={s && pickItem(s, cards)} onOpen={onOpen} readOnly={readOnly} />)}
      </ul>
      <p className="sheet-foot"><span>{t('binder.pageN', { n: n + 1 })}</span><span>{have}/{total}</span></p>
    </section>
  )
}

const Sleeve = memo(function Sleeve({ slot, card, item, onOpen, readOnly }) {
  const state = stateOf(card), fx = useSleeved(state)
  if (!slot) return <li className="sleeve void" aria-hidden="true" />
  const name = slotName(slot), real = cardImage(card?.tcg_image), art = imageOf(item), want = upgradeOf(card)
  const wants = want ? `. ${t(readOnly ? 'want.theirs' : 'want.mine', { what: want.info || want.id })}` : ''
  return (
    <li className={`sleeve ${state}${real ? ' has-card' : ''}${want ? ' upgrade' : ''}${fx}`}>
      <Face still={readOnly && !real} onClick={() => onOpen(slot.id)} aria-label={t(readOnly && !real ? 'binder.state' : real ? 'binder.see' : 'binder.open', { name, state: t(`state.${state}`) }) + wants} title={name}>
        {real
          ? <img className="card-img" src={real} alt="" loading="lazy" decoding="async" crossOrigin="anonymous" />
          : <>
            <span className="num">{String(slot.num).padStart(4, '0')}</span>
            {art && <img className="art" src={art} alt="" loading="lazy" decoding="async" />}
            <strong>{name}</strong>
          </>}
        {want && <WantArt src={cardImage(want.image)} className="card-img" theirs={readOnly} />}
        {state !== 'falta' && <i className={`dot ${state}`} aria-hidden="true" />}
      </Face>
    </li>
  )
})

// En una colección compartida, la funda sin carta enlazada es solo un dibujo (no se abre nada).
const Face = ({ still, onClick, ...p }) => (still ? <div role="img" {...p} /> : <button onClick={onClick} {...p} />)
