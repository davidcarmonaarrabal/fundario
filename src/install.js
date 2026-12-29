import { useSyncExternalStore } from 'react'

// Instalar la app. En Android (y en Chrome y Edge de ordenador) el navegador avisa de que se puede instalar y deja
// abrir su ventana desde un botón. En iPhone y iPad no hay forma de abrirla: solo se pueden explicar los pasos.
const has = typeof window !== 'undefined'
const ua = has ? navigator.userAgent : ''
// El iPad se presenta como un Mac, pero con pantalla táctil.
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
const android = /Android/.test(ua)
export const mobile = ios || android
// Los navegadores de dentro de otras apps (Instagram, por ejemplo) no se identifican como Safari y no pueden instalar.
const iosCan = ios && /Safari\//.test(ua)
const installed = () => has && (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)

let event = null, done = false
const listeners = new Set()
const changed = () => listeners.forEach((f) => f())
if (has) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); event = e; changed() })
  addEventListener('appinstalled', () => { event = null; done = true; changed() })
}

// prompt: hay botón de instalar; ios y android: solo pasos; null: ya está instalada o aquí no se puede.
const way = () => (done || installed() ? null : event ? 'prompt' : iosCan ? 'ios' : android ? 'android' : null)
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const useInstall = () => useSyncExternalStore(subscribe, way)

// Abre la ventana de instalación del navegador. Devuelve si se ha aceptado. Cada aviso solo sirve una vez.
export async function install() {
  const e = event
  if (!e) return false
  event = null
  try {
    await e.prompt()
    const { outcome } = await e.userChoice
    if (outcome === 'accepted') done = true
    return outcome === 'accepted'
  } finally { changed() }
}

// Quien dice «Ahora no» no vuelve a ver la invitación en 30 días.
const KEY = 'fundario:instalar-luego'
export const snoozed = () => { try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < 30 * 864e5 } catch { return false } }
export const snooze = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* sin espacio o bloqueado */ } }
