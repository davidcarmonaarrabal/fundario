import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEMO, sb, accountPrefs, cached, explain, forget, keep, lastUser, loadCards, localPrefs, saveCards, savePrefs } from './store.js'
import { cleanCard, emptyCard, hasData, nextState, pickItem, slotsFor, stateOf, withState } from './model.js'
import { nameOf, setLang, t } from './i18n.js'
import Auth, { NewPassword } from './Auth.jsx'
import Album from './Album.jsx'
import Binder from './Binder.jsx'
import Hunt from './Hunt.jsx'
import Progress from './Progress.jsx'
import Settings from './Settings.jsx'
import Card from './Card.jsx'
import Legal from './Legal.jsx'
import { withTransition } from './motion.js'
import Logo from './Logo.jsx'

// Iconos de la barra de abajo en el móvil.
const ICONS = {
  '/': <><rect x="4" y="3" width="7" height="8" rx="1.5" /><rect x="13" y="3" width="7" height="8" rx="1.5" /><rect x="4" y="13" width="7" height="8" rx="1.5" /><rect x="13" y="13" width="7" height="8" rx="1.5" /></>,
  '/carpeta': <><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zM12 6v14" /></>,
  '/pendientes': <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>,
  '/estadisticas': <path d="M5 20V11M12 20V4M19 20v-6" />,
  '/ajustes': <><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></>,
}
const TABS = [['/', 'tab.album'], ['/carpeta', 'tab.binder'], ['/pendientes', 'tab.hunt'], ['/estadisticas', 'tab.stats'], ['/ajustes', 'tab.settings']]
const OLD = { '/progreso': '/estadisticas' }
const LEGAL = ['/privacidad', '/condiciones']
const DEMO_USER = { id: 'demo', email: 'demo' }
const PREVIEW = import.meta.env.MODE === 'preview'

export function usePath() {
  const [path, set] = useState(PREVIEW ? '/' : location.pathname)
  useEffect(() => {
    const f = () => set(location.pathname)
    if (!PREVIEW) addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  const go = useCallback((p) => {
    if (!PREVIEW) history.pushState(null, '', p)
    withTransition(() => { set(p); scrollTo(0, 0) })
  }, [])
  return [path, go]
}

export default function App() {
  const [path, go] = usePath()
  const [user, setUser] = useState(undefined) // undefined: cargando; null: sin sesión
  const [recovering, setRecovering] = useState(false)
  const [prefs, setPrefs] = useState(localPrefs)
  setLang(prefs.lang)

  useEffect(() => {
    if (prefs.theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = prefs.theme
  }, [prefs.theme])

  // Al entrar, las preferencias guardadas en la cuenta mandan sobre las del dispositivo.
  const enter = useCallback((u) => {
    setUser((old) => (old?.id === u.id && !old.offline ? old : u))
    const fromAccount = accountPrefs(u)
    if (Object.keys(fromAccount).length) setPrefs((p) => { const n = { ...p, ...fromAccount }; savePrefs(n, null); return n })
  }, [])

  useEffect(() => {
    if (DEMO) { if (lastUser()?.id === 'demo') enter(DEMO_USER); else setUser(null); return }
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      const u = session?.user
      if (u) enter({ id: u.id, email: u.email, prefs: u.user_metadata?.prefs })
      // Sin conexión puede no renovarse la sesión: se abre la última copia, solo para consultar.
      else if (event !== 'SIGNED_OUT' && !navigator.onLine && lastUser()) enter({ ...lastUser(), offline: true })
      else setUser(null)
    })
    return () => data.subscription.unsubscribe()
  }, [enter])

  const changePrefs = useCallback(async (patch) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    if (user) setUser({ ...user, prefs: next })
    try { await savePrefs(next, user); return true } catch { return false }
  }, [prefs, user])

  if (LEGAL.includes(path)) return <Legal page={path} go={go} />
  if (user === undefined) return <div className="loading" role="status"><Logo className="loader" /><p>{t('opening')}</p></div>
  if (recovering) return <NewPassword done={() => setRecovering(false)} />
  if (!user) return <Auth go={go} prefs={prefs} changePrefs={changePrefs} demo={() => { keep(DEMO_USER, cached('demo')); setUser(DEMO_USER) }} />
  return <Home key={user.id} user={user} path={OLD[path] || path} go={go} prefs={prefs} changePrefs={changePrefs}
    leave={() => { forget(user.id); setUser(null); go('/') }} />
}

function Home({ user, path, go, prefs, changePrefs, leave }) {
  const [cards, setCards] = useState(() => cached(user.id))
  const [status, setStatus] = useState('loading') // loading | ready | offline
  const [open, setOpen] = useState(null)
  const [toast, setToast] = useState(null)
  const now = useRef(cards)
  const timer = useRef()
  const slots = slotsFor(prefs)

  const put = useCallback((c) => { now.current = c; setCards(c); keep(user, c) }, [user])
  const say = useCallback((text, undo) => {
    clearTimeout(timer.current)
    setToast({ text, undo })
    timer.current = setTimeout(() => setToast(null), 6000)
  }, [])
  const load = useCallback(async () => {
    try { put(await loadCards(user.id)); setStatus('ready') } catch { setStatus('offline') }
  }, [user, put])

  useEffect(() => {
    load()
    const off = () => !DEMO && setStatus('offline')
    addEventListener('online', load)
    addEventListener('offline', off)
    return () => { removeEventListener('online', load); removeEventListener('offline', off); clearTimeout(timer.current) }
  }, [load])

  const canEdit = status === 'ready'
  const save = useCallback(async (list) => {
    if (!canEdit) { say(t(status === 'offline' ? 'say.offline' : 'say.loading')); return false }
    const clean = list.map(cleanCard)
    put({ ...now.current, ...Object.fromEntries(clean.map((c) => [c.item_id, c])) })
    try { await saveCards(user.id, clean); return true } catch (e) {
      say(t('say.notSaved', { why: explain(e) }))
      load()
      return false
    }
  }, [canEdit, status, put, say, load, user])

  // Cambia el estado de la carta que representa la casilla (en una casilla de varias formas, la de mejor estado).
  const cycle = useCallback((slot) => {
    const item = pickItem(slot, now.current)
    const before = now.current[item.id] || emptyCard(item.id)
    const s = nextState[stateOf(before)]
    const name = slot.species || nameOf(item)
    if (canEdit) say(t('say.state', { name, state: t(`state.${s}`) }), () => { setToast(null); save([before]) })
    save([{ ...before, ...withState(s) }])
  }, [save, say, canEdit])

  const page = TABS.some(([p]) => p === path) ? path : '/'
  const slot = useMemo(() => open && slots.find((s) => s.id === open), [open, slots])
  const saveCard = async (card, from) => {
    // Si en una casilla de varias formas se cambia la forma, la ficha se mueve a la nueva.
    const list = from && from !== card.item_id && hasData(now.current[from]) ? [emptyCard(from), card] : [card]
    if (await save(list)) say(t('say.saved', { name: slot.species || nameOf(slot.items.find((i) => i.id === card.item_id)) }))
  }
  return (
    <>
      <header className="bar">
        <a className="logo" href="/" onClick={(e) => { e.preventDefault(); go('/') }}><Logo /><span>Fundario</span></a>
        <nav aria-label={t('nav')}>
          {TABS.map(([p, k]) => (
            <a key={p} href={p} aria-current={page === p ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go(p) }}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{ICONS[p]}</svg><span>{t(k)}</span>
            </a>
          ))}
        </nav>
      </header>
      {DEMO && <p className="notice">{t('notice.demo')}</p>}
      {status === 'offline' && <p className="notice" role="status">{t('notice.offline')}</p>}
      <main>
        {page === '/' && <Album slots={slots} cards={cards} lang={prefs.lang} onOpen={setOpen} onCycle={cycle} />}
        {page === '/carpeta' && <Binder slots={slots} cards={cards} prefs={prefs} changePrefs={changePrefs} onOpen={setOpen} />}
        {page === '/pendientes' && <Hunt slots={slots} cards={cards} lang={prefs.lang} onOpen={setOpen} onCycle={cycle} />}
        {page === '/estadisticas' && <Progress slots={slots} cards={cards} prefs={prefs} />}
        {page === '/ajustes' && <Settings user={user} cards={cards} save={save} say={say} go={go} leave={leave} canEdit={canEdit}
          prefs={prefs} changePrefs={changePrefs} />}
      </main>
      {slot && <Card key={open} slot={slot} cards={cards} close={() => setOpen((o) => (o === open ? null : o))} save={saveCard} canEdit={canEdit} />}
      <div className="toast-zone" role="status">
        {toast && <div className="toast"><span>{toast.text}</span>{toast.undo && <button onClick={toast.undo}>{t('undo')}</button>}</div>}
      </div>
    </>
  )
}
