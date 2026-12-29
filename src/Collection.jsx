import { Suspense, lazy, useMemo, useState } from 'react'
import { OPTIONS, slotsFor, tally } from './model.js'

const Binder = lazy(() => import('./Binder.jsx'))
const Hunt = lazy(() => import('./Hunt.jsx'))
const Wanted = lazy(() => import('./Wanted.jsx'))
export const VIEWS = [['carpeta', 'tab.binder'], ['pendientes', 'tab.hunt'], ['busca', 'tab.wanted']]

// La colección de otra persona, solo para mirar: por un enlace compartido o de un amigo.
// Qué formas cuentan es lo que haya elegido esa persona; el formato de página lo elige quien mira.
export function useCollection(data) {
  const forms = useMemo(() => Object.fromEntries(OPTIONS.map((o) => [o, data?.prefs?.[o]])), [data])
  const slots = useMemo(() => slotsFor(forms), [forms])
  const total = data ? tally(slots, data.cards) : null
  return { slots, total }
}

export default function Collection({ data, slots, view }) {
  const [look, setLook] = useState(() => ({ binder: data.prefs.binder || '3x3', binderGen: !!data.prefs.binderGen }))
  return (
    <Suspense fallback={null}>
      {view === 'carpeta' && <Binder slots={slots} cards={data.cards} prefs={look} changePrefs={(p) => setLook((l) => ({ ...l, ...p }))} onOpen={() => {}} readOnly />}
      {view === 'pendientes' && <Hunt slots={slots} cards={data.cards} />}
      {view === 'busca' && <Wanted slots={slots} cards={data.cards} />}
    </Suspense>
  )
}
