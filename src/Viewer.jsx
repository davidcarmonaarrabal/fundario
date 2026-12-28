import { useEffect, useRef, useState } from 'react'
import { cardImage } from './tcgdex.js'
import { t } from './i18n.js'
import { reducedMotion } from './motion.js'

// Visor de cartas a tamaño completo. La carta se inclina siguiendo el puntero, con un reflejo como
// el de una carta de verdad bajo la luz; con la lupa se amplía para ver el arte de cerca.
// list: [{ id, name, image, caption }]; con más de una carta se pasa de una a otra.
export default function Viewer({ list, start = 0, close, onEdit }) {
  const ref = useRef()
  const card = useRef()
  const [i, setI] = useState(start)
  const [dir, setDir] = useState('')
  const [zoom, setZoom] = useState(false)
  const item = list[i]
  const many = list.length > 1
  useEffect(() => { ref.current.showModal() }, [])

  const go = (d) => {
    if (!many) return
    setDir(d > 0 ? 'next' : 'prev')
    setZoom(false)
    setI((n) => (n + d + list.length) % list.length)
  }
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    const f = (e) => {
      if (e.key === 'ArrowRight') goRef.current(1)
      else if (e.key === 'ArrowLeft') goRef.current(-1)
    }
    const el = ref.current
    el.addEventListener('keydown', f)
    return () => el.removeEventListener('keydown', f)
  }, [])

  // Las de al lado se cargan antes, para que pasar de carta sea inmediato.
  useEffect(() => {
    if (!many) return
    for (const d of [1, -1]) new Image().src = cardImage(list[(i + d + list.length) % list.length].image, 'high')
  }, [i, many, list])

  // Inclinación y lupa: se escriben como variables CSS, sin volver a pintar React a cada movimiento.
  const setVars = (x, y) => {
    const el = card.current
    if (!el) return
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
    el.style.setProperty('--rx', `${(0.5 - y) * 18}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 22}deg`)
  }
  const point = (e) => {
    const r = card.current.getBoundingClientRect()
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]
  }
  const swipe = useRef(null)
  const onMove = (e) => {
    if (e.pointerType === 'touch' && !zoom) return
    if (!zoom && reducedMotion()) return
    setVars(...point(e))
  }
  const onDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY, t: e.pointerType }; if (zoom) setVars(...point(e)) }
  const onUp = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (!zoom && s.t === 'touch' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { go(dx < 0 ? 1 : -1); return }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { setVars(...point(e)); setZoom((z) => !z) }
  }
  const rest = () => { if (!zoom) setVars(0.5, 0.5) }

  const big = cardImage(item.image, 'high')
  return (
    <dialog ref={ref} className="viewer" onClose={(e) => { if (e.target === e.currentTarget) setTimeout(close, reducedMotion() ? 0 : 200) }} aria-label={t('viewer.title', { name: item.name })}>
      <button type="button" className="viewer-x" onClick={() => ref.current.close()} aria-label={t('viewer.close')}>×</button>
      <div className={`stage${zoom ? ' zoomed' : ''}`}>
        {many && <button type="button" className="viewer-nav prev" onClick={() => go(-1)} aria-label={t('viewer.prev')}>‹</button>}
        <div key={item.id} ref={card} className={`holo ${dir}`} onPointerMove={onMove} onPointerLeave={rest} onPointerDown={onDown} onPointerUp={onUp}
          onPointerCancel={() => { swipe.current = null }}>
          <img src={big} alt={item.name} width="600" height="825" crossOrigin="anonymous" draggable="false" />
          <span className="glare" aria-hidden="true" />
        </div>
        {many && <button type="button" className="viewer-nav next" onClick={() => go(1)} aria-label={t('viewer.next')}>›</button>}
      </div>
      <div className="viewer-bar">
        <div className="viewer-caption">
          <strong>{item.name}</strong>
          {item.caption && <span>{item.caption}</span>}
          {many && <span className="soft">{t('viewer.count', { i: i + 1, n: list.length })}</span>}
        </div>
        <div className="viewer-actions">
          <button type="button" className="ghost" aria-pressed={zoom} onClick={() => { setVars(0.5, 0.5); setZoom((z) => !z) }}>{t('viewer.zoom')}</button>
          {onEdit && <button type="button" className="ghost" onClick={() => { const id = item.id; ref.current.close(); onEdit(id) }}>{t('viewer.edit')}</button>}
          <a className="ghost" href={big} target="_blank" rel="noreferrer">{t('viewer.original')}</a>
        </div>
      </div>
    </dialog>
  )
}

// Lo que se ve debajo de la carta: set, numeración e ilustrador, si los hay.
export const captionOf = (card) => [card?.set_name, card?.number, card?.artist && t('viewer.artist', { a: card.artist })].filter(Boolean).join(' · ')
