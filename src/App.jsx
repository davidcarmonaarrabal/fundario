import { useCallback, useEffect, useRef, useState } from 'react'
import { DEMO, sb, cached, explain, forget, keep, lastUser, loadCards, saveCards } from './store.js'
import { LABEL, cleanCard, emptyCard, nextState, stateOf, withState } from './model.js'
import { ITEMS } from './model.js'
import Auth, { NewPassword } from './Auth.jsx'
import Album from './Album.jsx'
import Progress from './Progress.jsx'
import Settings from './Settings.jsx'
import Card from './Card.jsx'
import Legal from './Legal.jsx'

const TABS = [['/', 'Álbum'], ['/progreso', 'Progreso'], ['/ajustes', 'Ajustes']]
const LEGAL = ['/privacidad', '/condiciones']
const DEMO_USER = { id: 'demo', email: 'Modo demo' }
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
    set(p)
    scrollTo(0, 0)
  }, [])
  return [path, go]
}

export default function App() {
  const [path, go] = usePath()
  const [user, setUser] = useState(undefined) // undefined: cargando; null: sin sesión
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    if (DEMO) { setUser(lastUser()?.id === 'demo' ? DEMO_USER : null); return }
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      const u = session?.user
      if (u) setUser((old) => (old?.id === u.id && !old.offline ? old : { id: u.id, email: u.email }))
      // Sin conexión puede no renovarse la sesión: se abre la última copia, solo para consultar.
      else if (event !== 'SIGNED_OUT' && !navigator.onLine && lastUser()) setUser({ ...lastUser(), offline: true })
      else setUser(null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (LEGAL.includes(path)) return <Legal page={path} go={go} />
  if (user === undefined) return <p className="center" role="status">Abriendo tu álbum…</p>
  if (recovering) return <NewPassword done={() => setRecovering(false)} />
  if (!user) return <Auth go={go} demo={() => { keep(DEMO_USER, cached('demo')); setUser(DEMO_USER) }} />
  return <Home key={user.id} user={user} path={path} go={go} leave={() => { forget(user.id); setUser(null); go('/') }} />
}

function Home({ user, path, go, leave }) {
  const [cards, setCards] = useState(() => cached(user.id))
  const [status, setStatus] = useState('loading') // loading | ready | offline
  const [open, setOpen] = useState(null)
  const [toast, setToast] = useState(null)
  const now = useRef(cards)
  const timer = useRef()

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
    if (!canEdit) { say(status === 'offline' ? 'Sin conexión puedes consultar, pero no cambiar nada.' : 'Espera un momento, estamos cargando tu álbum.'); return false }
    const clean = list.map(cleanCard)
    put({ ...now.current, ...Object.fromEntries(clean.map((c) => [c.item_id, c])) })
    try { await saveCards(user.id, clean); return true } catch (e) {
      say(`No se ha guardado. ${explain(e)}`)
      load()
      return false
    }
  }, [canEdit, status, put, say, load, user])

  const cycle = useCallback((item) => {
    const before = now.current[item.id] || emptyCard(item.id)
    const s = nextState[stateOf(before)]
    if (canEdit) say(`${item.name}: ${LABEL[s]}`, () => { setToast(null); save([before]) })
    save([{ ...before, ...withState(s) }])
  }, [save, say, canEdit])

  const page = TABS.some(([p]) => p === path) ? path : '/'
  const item = open && ITEMS.find((i) => i.id === open)
  return (
    <>
      <header className="bar">
        <a className="logo" href="/" onClick={(e) => { e.preventDefault(); go('/') }}>Fundario</a>
        <nav aria-label="Secciones">
          {TABS.map(([p, t]) => (
            <a key={p} href={p} aria-current={page === p ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go(p) }}>{t}</a>
          ))}
        </nav>
      </header>
      {DEMO && <p className="notice">Demo: lo que marques se guarda solo en este navegador.</p>}
      {status === 'offline' && <p className="notice" role="status">Sin conexión. Ves la última copia guardada y no puedes hacer cambios.</p>}
      <main>
        {page === '/' && <Album cards={cards} onOpen={setOpen} onCycle={cycle} />}
        {page === '/progreso' && <Progress cards={cards} />}
        {page === '/ajustes' && <Settings user={user} cards={cards} save={save} say={say} go={go} leave={leave} canEdit={canEdit} />}
      </main>
      {item && <Card key={open} item={item} card={cards[open]} close={() => setOpen(null)}
        save={async (c) => { if (await save([c])) say(`${item.name}: ficha guardada`) }} canEdit={canEdit} />}
      <div className="toast-zone" role="status">
        {toast && <div className="toast"><span>{toast.text}</span>{toast.undo && <button onClick={toast.undo}>Deshacer</button>}</div>}
      </div>
    </>
  )
}
