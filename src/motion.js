import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Clases para animar el cambio de estado de una funda: el color nuevo entra desde abajo,
// como una carta que se mete en la funda. Solo cuando el estado cambia, no al aparecer.
export function useSleeved(state) {
  const prev = useRef(state)
  const [fx, setFx] = useState('')
  useEffect(() => {
    if (prev.current === state) return
    const from = prev.current
    prev.current = state
    if (reducedMotion()) return
    setFx(` from-${from} to-${state}`)
    const id = setTimeout(() => setFx(''), 1300)
    return () => clearTimeout(id)
  }, [state])
  return fx
}

// Cambia de pantalla con un fundido, si el navegador sabe hacerlo.
export function withTransition(update) {
  if (typeof document === 'undefined' || !document.startViewTransition || reducedMotion()) { update(); return }
  document.startViewTransition(() => flushSync(update))
}
