import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { STATES } from './model.js'
import { t } from './i18n.js'
import Logo from './Logo.jsx'

// Recorrido por la app para quien empieza: [clave de los textos, pantalla, parte que se resalta].
// Sin parte que resaltar, el mensaje sale en el centro. Solo enseña: mientras está abierto no se cambia nada del álbum.
const STEPS = [
  ['welcome', '/', null],
  ['state', '/', '.pocket .state'],
  ['card', '/', '.pocket .face'],
  ['filters', '/', '.album .filters'],
  ['binder', '/carpeta', '.spread'],
  ['hunt', '/pendientes', '.hunt-list'],
  ['stats', '/estadisticas', '.progress .total'],
  ['forms', '/ajustes', '.settings .options'],
  ['excel', '/ajustes', '.settings .button:has(#excel)'],
  ['friends', '/', '.me-link'],
]
const GAP = 14, EDGE = 12, PAD = 6

export default function Tour({ page, show, close }) {
  const [n, setN] = useState(0)
  const dialog = useRef(), hole = useRef(), tip = useRef(), title = useRef()
  const [key, path, target] = STEPS[n]
  const last = n === STEPS.length - 1
  const move = useCallback((d) => setN((i) => Math.min(STEPS.length - 1, Math.max(0, i + d))), [])

  useLayoutEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])
  useEffect(() => { if (page !== path) show(path) }, [page, path, show])
  useEffect(() => { title.current.focus({ preventScroll: true }) }, [n])

  // Coloca el foco y el mensaje. Se repasa en cada fotograma porque la pantalla puede estar
  // descargándose todavía, y al cargar las imágenes o girar el móvil las cosas cambian de sitio.
  useLayoutEffect(() => {
    let id, found = null
    const place = () => {
      id = requestAnimationFrame(place)
      const box = hole.current, msg = tip.current
      if (!box || !msg) return
      const vw = document.documentElement.clientWidth, vh = innerHeight
      const w = msg.offsetWidth, h = msg.offsetHeight
      const el = target && page === path ? document.querySelector(target) : null
      if (el && el !== found) {
        found = el
        if (key === 'friends') scrollTo(0, 0)
        else {
          // En el centro si el mensaje cabe debajo; si no, arriba del todo para dejarle sitio.
          const r = el.getBoundingClientRect(), middle = (vh - r.height) / 2
          const top = middle >= h + PAD + GAP + EDGE ? middle : EDGE + PAD
          scrollTo({ top: scrollY + r.top - top, behavior: 'instant' })
        }
      }
      let x = (vw - w) / 2, y = (vh - h) / 2
      box.classList.toggle('none', !el)
      if (el) {
        const r = el.getBoundingClientRect()
        const top = Math.max(EDGE, r.top - PAD), left = Math.max(4, r.left - PAD), right = Math.min(vw - 4, r.right + PAD)
        const bottom = Math.max(top, Math.min(vh - EDGE, r.bottom + PAD))
        Object.assign(box.style, { top: `${top}px`, left: `${left}px`, width: `${right - left}px`, height: `${bottom - top}px` })
        x = Math.min(vw - w - EDGE, Math.max(EDGE, (left + right - w) / 2))
        // Debajo si cabe; si no, encima; y si la parte ocupa casi toda la pantalla, abajo del todo.
        y = bottom + GAP + h <= vh - EDGE ? bottom + GAP : top - GAP - h >= EDGE ? top - GAP - h : vh - h - EDGE
      }
      msg.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(EDGE, y))}px)`
    }
    place()
    return () => cancelAnimationFrame(id)
  }, [key, page, path, target])

  const keys = (e) => {
    if (e.key === 'ArrowRight' && !last) move(1)
    if (e.key === 'ArrowLeft') move(-1)
  }
  return (
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" aria-describedby="tour-text" onKeyDown={keys}
      onClose={close}>
      <div ref={hole} className="tour-hole none" aria-hidden="true" />
      <div ref={tip} className="tour-tip">
        {key === 'welcome' && <Logo />}
        <h2 id="tour-title" ref={title} tabIndex={-1}>{t(`tour.${key}`)}</h2>
        <p id="tour-text">{t(`tour.${key}.text`)}</p>
        {key === 'state' && <ul className="tour-states">{STATES.map((s) => <li key={s} className={s}><b>{t(`state.${s}`)}</b> {t(`tour.is.${s}`)}</li>)}</ul>}
        <div className="tour-actions">
          <small>{t('tour.step', { n: n + 1, total: STEPS.length })}</small>
          {!last && <button className="tour-skip" onClick={close}>{t('tour.skip')}</button>}
          {n > 0 && <button className="ghost" onClick={() => move(-1)}>{t('tour.back')}</button>}
          <button className="primary" onClick={() => (last ? close() : move(1))}>{t(n === 0 ? 'tour.start' : last ? 'tour.end' : 'tour.next')}</button>
        </div>
      </div>
    </dialog>
  )
}
