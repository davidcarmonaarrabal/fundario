import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { STATES } from './model.js'
import { t } from './i18n.js'
import Logo from './Logo.jsx'
import { reducedMotion } from './motion.js'

// Recorrido por la app para quien empieza: [clave de los textos, pantalla, parte que se resalta].
// Sin parte que resaltar, el mensaje sale en el centro. Solo enseña: mientras está abierto no se cambia nada del álbum.
const STEPS = [
  ['welcome', '/', null],
  ['state', '/', '.pocket .state'],
  ['card', '/', '.pocket .face'],
  ['own', '/', null],
  ['want', '/', null],
  ['filters', '/', '.album .filters'],
  ['binder', '/carpeta', '.spread'],
  ['hunt', '/pendientes', '.hunt-list'],
  ['stats', '/estadisticas', '.progress .total'],
  ['forms', '/ajustes', '.settings .options'],
  ['excel', '/ajustes', '.settings .button:has(#excel)'],
  ['profile', '/perfil', '.me-link'],
  ['friends', '/perfil', null],
]
// Un dibujo por paso; los trazos se dibujan solos al aparecer (pathLength iguala su duración).
const ICONS = {
  card: ['M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8.5 7h7v5h-7z', 'M8.5 15.5h7M8.5 18h4'],
  filters: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z', 'M15.5 15.5 20.5 20.5'],
  binder: ['M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5', 'M12 6c2-1.5 5-2 8-1.5v14c-3-.5-6 0-8 1.5', 'M12 6v14'],
  hunt: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'],
  stats: ['M5 20v-7', 'M12 20V9', 'M19 20V4'],
  forms: ['M4 7h10M18 7h2', 'M16 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z', 'M4 17h2M10 17h10', 'M8 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z'],
  excel: ['M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5', 'M12 15V4', 'M8 8l4-4 4 4'],
  profile: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4.5 20.5c0-4 3.4-6 7.5-6s7.5 2 7.5 6'],
  friends: ['M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', 'M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5', 'M16 5.5a3.3 3.3 0 0 1 0 6', 'M18 15c2 .7 3.5 2.3 3.5 5'],
}
const Icon = ({ paths }) => (
  <svg className="tour-icon" viewBox="0 0 24 24" aria-hidden="true">{paths.map((d, k) => <path key={d} d={d} pathLength="1" style={{ '--k': k }} />)}</svg>
)
// Lo que pasa dentro de la ficha y con los amigos no se puede señalar en un álbum vacío: se enseña con un dibujo animado.
const SCENES = {
  own: () => <><i className="mini" /><i className="mini chosen" /><i className="mini" /></>,
  want: () => <><i className="mini wish" /><span className="tour-got">{t('want.got')}</span><i className="mini chosen" /></>,
  friends: () => <><i className="tour-face">M</i><span className="tour-news"><b>@misty</b> {t('news.many', { n: 12 })}</span></>,
}
const GAP = 14, EDGE = 12, PAD = 6

export default function Tour({ page, show, close }) {
  const [n, setN] = useState(0)
  const dialog = useRef(), hole = useRef(), tip = useRef(), title = useRef()
  const [key, path, target] = STEPS[n]
  const last = n === STEPS.length - 1
  const Scene = SCENES[key]
  const move = useCallback((d) => setN((i) => Math.min(STEPS.length - 1, Math.max(0, i + d))), [])

  const at = useRef(null) // Dónde están ahora el foco y el mensaje: de ahí se deslizan al paso siguiente.
  const finish = () => dialog.current.close()

  useLayoutEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])
  // La pantalla nueva entra con un fundido.
  useLayoutEffect(() => {
    if (!reducedMotion()) document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' })
  }, [page])
  useEffect(() => { if (page !== path) show(path) }, [page, path, show])
  useEffect(() => { title.current.focus({ preventScroll: true }) }, [n])

  // Coloca el foco y el mensaje, acercándolos un poco en cada fotograma. Se repasa siempre porque la pantalla
  // puede estar descargándose todavía, y al cargar las imágenes o girar el móvil las cosas cambian de sitio.
  useLayoutEffect(() => {
    const calm = reducedMotion()
    let id, found = null, goal = null, until = 0, last = performance.now()
    const place = (time) => {
      id = requestAnimationFrame(place)
      const box = hole.current, msg = tip.current
      if (!box || !msg) return
      const vw = document.documentElement.clientWidth, vh = innerHeight
      const w = msg.offsetWidth, h = msg.offsetHeight
      const el = target && page === path ? document.querySelector(target) : null
      if (target && !el && at.current) { last = time; return } // Aún no está: se espera sin mover nada.
      if (el && el !== found) {
        const r = el.getBoundingClientRect(), middle = (vh - r.height) / 2
        // En el centro si el mensaje cabe debajo; si no, arriba del todo para dejarle sitio.
        const top = middle >= h + PAD + GAP + EDGE ? middle : EDGE + PAD
        const max = document.documentElement.scrollHeight - vh
        goal = key === 'profile' ? 0 : Math.round(Math.max(0, Math.min(max, scrollY + r.top - top)))
        until = time + 1200
        found = el
        scrollTo({ top: goal, behavior: calm ? 'instant' : 'smooth' })
      }
      let to = { t: vh / 2, l: vw / 2, r: vw / 2, b: vh / 2, x: (vw - w) / 2, y: (vh - h) / 2 }
      box.classList.toggle('none', !el)
      if (el) {
        // Mientras la pantalla se desplaza se apunta a donde quedará la parte, no a donde está.
        if (goal !== null && (Math.abs(scrollY - goal) < 1 || time > until)) goal = null
        const ahead = goal === null ? 0 : scrollY - goal
        const r = el.getBoundingClientRect()
        const t = Math.max(EDGE, r.top + ahead - PAD), l = Math.max(4, r.left - PAD), right = Math.min(vw - 4, r.right + PAD)
        const b = Math.max(t, Math.min(vh - EDGE, r.bottom + ahead + PAD))
        // Debajo si cabe; si no, encima; y si la parte ocupa casi toda la pantalla, abajo a la derecha.
        const below = b + GAP + h <= vh - EDGE, above = t - GAP - h >= EDGE
        const y = below ? b + GAP : above ? t - GAP - h : vh - h - EDGE
        const x = below || above ? (l + right - w) / 2 : right - w - GAP
        to = { t, l, r: right, b, x: Math.min(vw - w - EDGE, Math.max(EDGE, x)), y: Math.max(EDGE, y) }
      }
      const k = calm || !at.current ? 1 : 1 - Math.exp(-Math.min(50, Math.max(0, time - last)) / 110)
      last = time
      const from = at.current || to, p = {}
      for (const c in to) p[c] = Math.abs(to[c] - from[c]) < 0.3 ? to[c] : from[c] + (to[c] - from[c]) * k
      at.current = p
      Object.assign(box.style, { top: `${p.t}px`, left: `${p.l}px`, width: `${p.r - p.l}px`, height: `${p.b - p.t}px` })
      msg.style.transform = `translate(${p.x}px, ${p.y}px)`
    }
    place(last)
    return () => cancelAnimationFrame(id)
  }, [key, page, path, target])

  const keys = (e) => {
    if (e.key === 'ArrowRight' && !last) move(1)
    if (e.key === 'ArrowLeft') move(-1)
  }
  return (
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" aria-describedby="tour-text" onKeyDown={keys}
      onClose={() => setTimeout(close, reducedMotion() ? 0 : 260)}>
      <div ref={hole} className="tour-hole none" aria-hidden="true"><i key={key} /></div>
      <div ref={tip} className="tour-tip">
        <span className="tour-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(n + 1) / STEPS.length})` }} /></span>
        <div key={key} className="tour-body">
          {key === 'welcome' && <Logo />}
          <div className="tour-head">
            {ICONS[key] && <Icon paths={ICONS[key]} />}
            {key === 'state' && <span className="tour-sleeve" aria-hidden="true" />}
            <h2 id="tour-title" ref={title} tabIndex={-1}>{t(`tour.${key}`)}</h2>
          </div>
          {Scene && <div className={`tour-scene ${key}`} aria-hidden="true"><Scene /></div>}
          <p id="tour-text">{t(`tour.${key}.text`)}</p>
          {key === 'state' && <ul className="tour-states">{STATES.map((s, k) => <li key={s} className={s} style={{ '--k': k }}><b>{t(`state.${s}`)}</b> {t(`tour.is.${s}`)}</li>)}</ul>}
        </div>
        <div className="tour-actions">
          <small>{t('tour.step', { n: n + 1, total: STEPS.length })}</small>
          {!last && <button className="tour-skip" onClick={finish}>{t('tour.skip')}</button>}
          {n > 0 && <button className="ghost" onClick={() => move(-1)}>{t('tour.back')}</button>}
          <button className="primary" onClick={() => (last ? finish() : move(1))}>{t(n === 0 ? 'tour.start' : last ? 'tour.end' : 'tour.next')}</button>
        </div>
      </div>
    </dialog>
  )
}
