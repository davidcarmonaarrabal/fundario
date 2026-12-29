import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEMO, sb, accountPrefs, cached, explain, forget, getProfile, keep, lastUser, loadCards, localPrefs, myFriends, saveCards, savePrefs } from './store.js'
import { cleanCard, emptyCard, hasData, nextState, pickItem, slotsFor, stamp, stateOf, withState } from './model.js'
import { nameOf, setLang, t } from './i18n.js'
import Album from './Album.jsx'
import { withTransition } from './motion.js'
import Logo from './Logo.jsx'
import Avatar from './Avatar.jsx'
import { InstallBanner } from './Install.jsx'

// Cada pantalla se descarga cuando hace falta; el álbum, que es la primera, va en el archivo principal.
// Con la app ya abierta, el resto se descarga en segundo plano para que cambiar de pestaña sea inmediato.
const PARTS = {
  auth: () => import('./Auth.jsx'), binder: () => import('./Binder.jsx'), hunt: () => import('./Hunt.jsx'),
  progress: () => import('./Progress.jsx'), settings: () => import('./Settings.jsx'), card: () => import('./Card.jsx'),
  legal: () => import('./Legal.jsx'), shared: () => import('./Shared.jsx'),
  profile: () => import('./Profile.jsx'), friend: () => import('./Friend.jsx'), tour: () => import('./Tour.jsx'),
}
const Auth = lazy(PARTS.auth)
const NewPassword = lazy(() => PARTS.auth().then((m) => ({ default: m.NewPassword })))
const Binder = lazy(PARTS.binder)
const Hunt = lazy(PARTS.hunt)
const Progress = lazy(PARTS.progress)
const Settings = lazy(PARTS.settings)
const Card = lazy(PARTS.card)
const Legal = lazy(PARTS.legal)
const Shared = lazy(PARTS.shared)
const Profile = lazy(PARTS.profile)
const Friend = lazy(PARTS.friend)
const Tour = lazy(PARTS.tour)
// Colección de un amigo: /amigos/<nombre de usuario>
const FRIEND = /^\/amigos\/([a-z0-9_]{3,20})\/?$/i
// Enlace de colección compartida: /c/<código>
const SHARED = /^\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i
const preload = () => Object.values(PARTS).forEach((f) => f().catch(() => {}))
const Opening = () => <div className="loading" role="status"><Logo className="loader" /><p>{t('opening')}</p></div>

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
  // Para la guía: cambia de pantalla sin llenar el historial del navegador.
  const show = useCallback((p) => { if (!PREVIEW) history.replaceState(null, '', p); set(p) }, [])
  return [path, go, show]
}

export default function App() {
  const [path, go, show] = usePath()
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

  const shared = path.match(SHARED)
  if (shared) return <Suspense fallback={<Opening />}><Shared token={shared[1].toLowerCase()} go={go} /></Suspense>
  if (LEGAL.includes(path)) return <Suspense fallback={<Opening />}><Legal page={path} go={go} /></Suspense>
  if (user === undefined) return <Opening />
  if (recovering) return <Suspense fallback={<Opening />}><NewPassword done={() => setRecovering(false)} /></Suspense>
  if (!user) return <Suspense fallback={<Opening />}><InstallBanner /><Auth go={go} prefs={prefs} changePrefs={changePrefs} demo={() => { keep(DEMO_USER, cached('demo')); setUser(DEMO_USER) }} /></Suspense>
  return <Home key={user.id} user={user} path={OLD[path] || path} go={go} show={show} prefs={prefs} changePrefs={changePrefs}
    leave={() => { forget(user.id); setUser(null); go('/') }} />
}

function Home({ user, path, go, show, prefs, changePrefs, leave }) {
  const [cards, setCards] = useState(() => cached(user.id))
  const [status, setStatus] = useState('loading') // loading | ready | offline
  const [open, setOpen] = useState(null)
  const [toast, setToast] = useState(null)
  const now = useRef(cards)
  const timer = useRef()
  const slots = slotsFor(prefs)
  // Perfil (undefined: cargando; null: sin perfil; false: falta actualizar la base de datos) y amigos.
  const [profile, setProfile] = useState(DEMO ? null : undefined)
  const [friends, setFriends] = useState(null)
  const reloadFriends = useCallback(() => myFriends().then(setFriends, () => setFriends([])), [])
  useEffect(() => {
    if (DEMO || user.offline) return
    getProfile().then((p) => { setProfile(p); if (p) reloadFriends() }, () => setProfile(false))
  }, [user, reloadFriends])
  const changeProfile = useCallback((p) => { setProfile((old) => { if (!old && p) reloadFriends(); return p }) }, [reloadFriends])
  const requests = (friends || []).filter((f) => f.status === 'pending' && !f.outgoing).length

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
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200))
    idle(preload)
  }, [])
  useEffect(() => {
    load()
    const off = () => !DEMO && setStatus('offline')
    addEventListener('online', load)
    addEventListener('offline', off)
    return () => { removeEventListener('online', load); removeEventListener('offline', off); clearTimeout(timer.current) }
  }, [load])

  const canEdit = status === 'ready'
  // La guía sale sola una vez, a quien entra en el álbum y lo tiene vacío. Con cuenta manda lo guardado en ella,
  // porque en el mismo dispositivo puede haberla visto otra persona. Se repite desde Ajustes.
  const [tour, setTour] = useState(false)
  const tourSeen = DEMO ? prefs.tour : user.prefs?.tour
  useEffect(() => {
    if (canEdit && !tourSeen && path === '/' && !Object.values(now.current).some(hasData)) setTour(true)
  }, [canEdit]) // eslint-disable-line react-hooks/exhaustive-deps
  const endTour = () => { setTour(false); show('/'); scrollTo(0, 0); if (!tourSeen) changePrefs({ tour: true }) }
  const save = useCallback(async (list) => {
    if (!canEdit) { say(t(status === 'offline' ? 'say.offline' : 'say.loading')); return false }
    const clean = list.map((c) => cleanCard(stamp(now.current[c.item_id], cleanCard(c))))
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

  // Varias casillas a la vez: mismo estado (o marcar que hay que cambiarles la funda), con deshacer.
  const bulk = useCallback((list, patch) => {
    if (!list.length) return
    const before = list.map((slot) => { const id = pickItem(slot, now.current).id; return now.current[id] || emptyCard(id) })
    const after = before.map((c) => ({ ...c, ...(patch.state ? withState(patch.state) : { change_sleeve: true }) }))
    const what = patch.state ? t(`state.${patch.state}`) : t('flag.sleeve')
    if (canEdit) say(t('say.bulk', { n: list.length, what }), () => { setToast(null); save(before) })
    save(after)
  }, [save, say, canEdit])

  const friend = path.match(FRIEND)
  const page = friend ? 'friend' : path === '/perfil' ? '/perfil' : TABS.some(([p]) => p === path) ? path : '/'
  // Al abrir el perfil se vuelven a pedir las solicitudes, por si ha llegado alguna.
  useEffect(() => { if (page === '/perfil' && profile) reloadFriends() }, [page, profile, reloadFriends])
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
        <a className={'me-link' + (page === '/perfil' ? ' on' : '')} href="/perfil" aria-current={page === '/perfil' ? 'page' : undefined}
          aria-label={requests ? t('prof.linkN', { n: requests }) : t('prof.link')} onClick={(e) => { e.preventDefault(); go('/perfil') }}>
          <Avatar profile={profile || { username: user.email }} size={34} />
          {(requests > 0 || (profile === null && !DEMO)) && <i className="me-dot">{requests || ''}</i>}
        </a>
      </header>
      {DEMO && <p className="notice">{t('notice.demo')}</p>}
      {status === 'offline' && <p className="notice" role="status">{t('notice.offline')}</p>}
      {!tour && <InstallBanner />}
      <main>
        <Suspense fallback={null}>
        {page === '/' && <Album slots={slots} cards={cards} lang={prefs.lang} onOpen={setOpen} onCycle={cycle} onBulk={bulk} />}
        {page === '/carpeta' && <Binder slots={slots} cards={cards} prefs={prefs} changePrefs={changePrefs} onOpen={setOpen} />}
        {page === '/pendientes' && <Hunt slots={slots} cards={cards} lang={prefs.lang} onOpen={setOpen} onCycle={cycle} />}
        {page === '/estadisticas' && <Progress slots={slots} cards={cards} prefs={prefs} />}
        {page === '/perfil' && <Profile profile={profile} setProfile={changeProfile} friends={friends} reload={reloadFriends} say={say} go={go} online={canEdit} />}
        {page === 'friend' && <Friend username={friend[1].toLowerCase()} go={go} />}
        {page === '/ajustes' && <Settings profile={profile} user={user} cards={cards} save={save} say={say} go={go} leave={leave} canEdit={canEdit}
          prefs={prefs} changePrefs={changePrefs} startTour={() => setTour(true)} />}
        </Suspense>
      </main>
      <Suspense fallback={null}>{slot && <Card key={open} slot={slot} cards={cards} close={() => setOpen((o) => (o === open ? null : o))} save={saveCard} canEdit={canEdit} />}</Suspense>
      <Suspense fallback={null}>{tour && <Tour page={page} show={show} close={endTour} />}</Suspense>
      <div className="toast-zone" role="status">
        {toast && <div className="toast"><span>{toast.text}</span>{toast.undo && <button onClick={toast.undo}>{t('undo')}</button>}</div>}
      </div>
    </>
  )
}
