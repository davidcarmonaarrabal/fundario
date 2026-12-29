import { AuthClient } from '@supabase/auth-js'
import { PostgrestClient } from '@supabase/postgrest-js'
import { cleanCard } from './model.js'
import { defaultLang, t } from './i18n.js'

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_KEY
export const DEMO = !url || !key
// Solo las dos piezas de Supabase que usa la app: la sesión y la base de datos. El cliente completo
// trae además almacenamiento, tiempo real y funciones, y pesa casi el doble. Los ajustes son los mismos
// que pone createClient, incluido el nombre con que guarda la sesión, para que nadie tenga que volver a entrar.
function client() {
  const base = url.endsWith('/') ? url : url + '/'
  const auth = new AuthClient({
    url: new URL('auth/v1', base).href, headers: { Authorization: `Bearer ${key}`, apikey: key },
    storageKey: `sb-${new URL(base).hostname.split('.')[0]}-auth-token`,
    autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: 'implicit',
  })
  const withSession = async (input, init) => {
    const { data } = await auth.getSession()
    const headers = new Headers(init?.headers)
    if (!headers.has('apikey')) headers.set('apikey', key)
    if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${data.session?.access_token ?? key}`)
    return fetch(input, { ...init, headers })
  }
  const rest = new PostgrestClient(new URL('rest/v1', base).href, { fetch: withSession })
  return { auth, from: (table) => rest.from(table), rpc: (fn, args, opts) => rest.rpc(fn, args, opts) }
}
export const sb = DEMO ? null : client()

const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin espacio o bloqueado */ } },
  del(k) { try { localStorage.removeItem(k) } catch { /* bloqueado */ } },
}
const LAST = 'fundario:ultima-sesion'
const cacheKey = (uid) => `fundario:cartas:${uid}`
export const lastUser = () => ls.get(LAST)
export const cached = (uid) => ls.get(cacheKey(uid)) || {}
export const keep = (user, cards) => { ls.set(LAST, { id: user.id, email: user.email, prefs: user.prefs }); ls.set(cacheKey(user.id), cards) }
export const forget = (uid) => { ls.del(LAST); ls.del(cacheKey(uid)) }

export async function loadCards(uid) {
  if (DEMO) return cached(uid)
  const out = {}
  // Supabase devuelve como mucho 1000 filas por petición: se piden por páginas.
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('cards').select('*').order('item_id').range(from, from + 999)
    if (error) throw error
    for (const r of data) out[r.item_id] = cleanCard(r)
    if (data.length < 1000) return out
  }
}

// Columnas añadidas después, que pueden faltar en una base sin actualizar, y el aviso si se pierde algo.
const NEWER = [
  [/want_(id|image|info)/, ['want_id', 'want_image', 'want_info'], 'want schema'],
  [/obtained_at|final_at/, ['obtained_at', 'final_at']],
  [/tcg_(id|image)/, ['tcg_id', 'tcg_image'], 'tcg schema'],
]
// Los guardados van en cola para que dos cambios seguidos no lleguen desordenados.
let queue = Promise.resolve()
export function saveCards(uid, cards) {
  if (DEMO) return Promise.resolve()
  const job = queue.then(async () => {
    for (let i = 0; i < cards.length; i += 500) {
      const rows = cards.slice(i, i + 500).map((c) => ({ ...c, user_id: uid }))
      const put = (list) => sb.from('cards').upsert(list, { onConflict: 'user_id,item_id' })
      // Si la base de datos aún no tiene las columnas nuevas (falta volver a ejecutar schema.sql), se guarda lo
      // demás sin ellas, y se avisa si se ha perdido un enlace o una carta que se busca.
      let list = rows, lost = null, { error } = await put(list)
      for (let missing; error && (missing = NEWER.find(([names, [k]]) => names.test(error.message || '') && k in list[0]));) {
        const [, keys, warn] = missing
        if (warn && rows.some((r) => r[keys[0]])) lost = new Error(warn)
        list = list.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !keys.includes(k))))
        ;({ error } = await put(list))
      }
      if (error || lost) throw error || lost
    }
  })
  queue = job.catch(() => {})
  return job
}

const ERRORS = [
  [/invalid login credentials/i, 'err.login'],
  [/email not confirmed/i, 'err.confirm'],
  [/rate limit|too many|security purposes/i, 'err.rate'],
  [/password.*(least|short|weak|characters)|weak_password/i, 'err.weak'],
  [/same.*password|different from the old/i, 'err.same'],
  [/provider is not enabled|unsupported provider/i, 'err.provider'],
  [/not authorized|sending.*email/i, 'err.mail'],
  [/tcg schema/, 'err.tcgSchema'],
  [/want schema/, 'err.wantSchema'],
  [/profiles_username_key|profiles_username_reserved|duplicate key/i, 'err.taken'],
  [/profiles_display_name_clean/, 'err.display'],
  [/payload too large|exceeded the maximum|mime type|row-level security.*objects|new row violates/i, 'err.photo'],
  [/friend limit: too many pending/, 'err.pending'],
  [/friend limit: too many friends/, 'err.friends'],
  [/fetch|network/i, 'err.net'],
]
export const explain = (e) => t(ERRORS.find(([r]) => r.test(e?.message || ''))?.[1] || 'err.other')

// Preferencias: idioma, tema, qué formas cuentan y si ya se ha visto la guía (tour). Se guardan en el dispositivo y, con cuenta, en ella.
const PREFS = 'fundario:preferencias'
export const DEFAULT_PREFS = { lang: defaultLang(), theme: 'auto', alt: true, mega: true, gmax: true, regional: true, binder: '3x3', binderGen: false, tour: false }
const pickPrefs = (p) => Object.fromEntries(Object.keys(DEFAULT_PREFS).filter((k) => p && k in p).map((k) => [k, p[k]]))
export const localPrefs = () => ({ ...DEFAULT_PREFS, ...pickPrefs(ls.get(PREFS)) })
export const accountPrefs = (user) => pickPrefs(user?.prefs)
export async function savePrefs(prefs, user) {
  ls.set(PREFS, prefs)
  if (DEMO || !user || user.offline) return
  const { error } = await sb.auth.updateUser({ data: { prefs } })
  if (error) throw error
}

export const signInWithGoogle = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } })

// Enlace para compartir la colección (solo lectura). Cada cuenta tiene como mucho uno.
export const shareUrl = (token) => `${location.origin}/c/${token}`
export async function getShare() {
  const { data, error } = await sb.from('shares').select('token').maybeSingle()
  if (error) throw error
  return data?.token || null
}
export async function createShare() {
  const { data, error } = await sb.from('shares').insert({}).select('token').single()
  if (error) throw error
  return data.token
}
export async function deleteShare() {
  const { error } = await sb.from('shares').delete().not('token', 'is', null)
  if (error) throw error
}
export async function loadShared(token) {
  const { data, error } = await sb.rpc('shared_collection', { p_token: token })
  if (error) throw error
  if (!data) return null
  return { prefs: pickPrefs(data.prefs), cards: Object.fromEntries((data.cards || []).map((c) => [c.item_id, cleanCard(c)])) }
}

// Perfil y amigos. El nombre de usuario es único: lo garantiza la base de datos.
export const USERNAME = /^[a-z0-9_]{3,20}$/
export const avatarUrl = (path) => path && url ? `${url.replace(/\/$/, '')}/storage/v1/object/public/avatars/${path}` : null
export async function getProfile() {
  const { data: s } = await sb.auth.getSession()
  const { data, error } = await sb.from('profiles').select('username, display_name, avatar_path').eq('user_id', s.session?.user.id).maybeSingle()
  if (error) throw error
  return data
}
export async function usernameTaken(name) {
  const { data, error } = await sb.rpc('username_available', { p_username: name })
  if (error) throw error
  return !data
}
// Crea el perfil o lo cambia. Devuelve el perfil guardado.
export async function saveProfile(had, patch) {
  const q = had ? sb.from('profiles').update(patch).not('username', 'is', null) : sb.from('profiles').insert(patch)
  const { data, error } = await q.select('username, display_name, avatar_path').single()
  if (error) throw error
  return data
}
// Fotos en Supabase Storage, en la carpeta de cada uno. Se pide directamente a su API: el cliente de
// almacenamiento de Supabase pesaría más que todo esto.
async function storage(path, init) {
  const { data } = await sb.auth.getSession()
  const res = await fetch(`${url.replace(/\/$/, '')}/storage/v1/${path}`, {
    ...init, headers: { apikey: key, Authorization: `Bearer ${data.session?.access_token}`, ...init.headers },
  })
  if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message || b.error || `storage ${res.status}`) }
  return data.session.user.id
}
export async function uploadAvatar(blob, old) {
  const { data } = await sb.auth.getSession()
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${data.session.user.id}/foto-${Date.now().toString(36)}.${ext}`
  await storage(`object/avatars/${path}`, { method: 'POST', body: blob, headers: { 'Content-Type': blob.type, 'Cache-Control': '31536000' } })
  const profile = await saveProfile(true, { avatar_path: path })
  if (old) removeAvatarFile(old)
  return profile
}
export const removeAvatarFile = (path) => storage('object/avatars', {
  method: 'DELETE', body: JSON.stringify({ prefixes: [path] }), headers: { 'Content-Type': 'application/json' },
}).catch(() => {})
// Al borrar la cuenta: todas las fotos de su carpeta, no solo la actual.
export async function removeAllAvatars() {
  const { data } = await sb.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  const res = await fetch(`${url.replace(/\/$/, '')}/storage/v1/object/list/avatars`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: uid, limit: 100 }),
  }).catch(() => null)
  const list = res?.ok ? await res.json() : []
  await Promise.all(list.filter((f) => f.name).map((f) => removeAvatarFile(`${uid}/${f.name}`)))
}
export async function removeAvatar(old) {
  const profile = await saveProfile(true, { avatar_path: null })
  if (old) removeAvatarFile(old)
  return profile
}
const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data }
export const searchProfiles = (q) => rpc('search_profiles', { p_query: q.trim().toLowerCase() })
export const myFriends = () => rpc('my_friends')
// Cartas nuevas de los amigos, por persona y día. null: la base de datos aún no tiene la función.
export const friendsNews = () => rpc('friends_news', { p_offset: new Date().getTimezoneOffset() })
  .catch((e) => { if (e?.code === 'PGRST202') return null; throw e })
export const befriend = (name) => rpc('befriend', { p_username: name })
export const unfriend = (name) => rpc('unfriend', { p_username: name })
export async function loadFriend(name) {
  const data = await rpc('friend_collection', { p_username: name })
  if (!data) return null
  return { profile: data.profile, prefs: pickPrefs(data.prefs), cards: Object.fromEntries((data.cards || []).map((c) => [c.item_id, cleanCard(c)])) }
}
