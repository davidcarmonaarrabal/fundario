import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { DEMO, loadShared } from './store.js'
import { OPTIONS, slotsFor, tally } from './model.js'
import { t } from './i18n.js'
import Logo from './Logo.jsx'

const Binder = lazy(() => import('./Binder.jsx'))
const Hunt = lazy(() => import('./Hunt.jsx'))
const TABS = [['carpeta', 'tab.binder'], ['pendientes', 'tab.hunt']]

// Colección compartida: la carpeta y los pendientes de otra persona, solo para mirar.
// Qué formas cuentan es lo que haya elegido quien la comparte; el formato de página lo elige quien mira.
export default function Shared({ token, go }) {
  const [data, setData] = useState(undefined) // undefined: cargando; null: no existe; false: error
  const [tab, setTab] = useState('carpeta')
  const [look, setLook] = useState({ binder: '3x3', binderGen: false })
  useEffect(() => {
    if (DEMO) { setData(null); return }
    loadShared(token).then((d) => {
      setData(d)
      if (d) setLook((l) => ({ binder: d.prefs.binder || l.binder, binderGen: !!d.prefs.binderGen }))
    }, () => setData(false))
  }, [token])
  const forms = useMemo(() => Object.fromEntries(OPTIONS.map((o) => [o, data?.prefs?.[o]])), [data])
  const slots = slotsFor(forms)
  const total = data ? tally(slots, data.cards) : null

  return (
    <>
      <header className="bar">
        <a className="logo" href="/" onClick={(e) => { e.preventDefault(); go('/') }}><Logo /><span>Fundario</span></a>
        {data && (
          <nav aria-label={t('nav')} className="shared-nav">
            {TABS.map(([k, label]) => <a key={k} href={`#${k}`} aria-current={tab === k ? 'page' : undefined} onClick={(e) => { e.preventDefault(); setTab(k) }}><span>{t(label)}</span></a>)}
          </nav>
        )}
      </header>
      {data === undefined && <div className="loading" role="status"><Logo className="loader" /><p>{t('shared.loading')}</p></div>}
      {(data === null || data === false) && (
        <main className="solo">
          <h1>{t(data === false ? 'shared.errorTitle' : 'shared.goneTitle')}</h1>
          <p>{t(data === false ? 'shared.error' : 'shared.gone')}</p>
          <a className="primary button" href="/" onClick={(e) => { e.preventDefault(); go('/') }}>{t('shared.mine')}</a>
        </main>
      )}
      {data && (
        <>
          <p className="notice shared-notice">
            <span>{t('shared.notice', { have: total.mejorable + total.definitiva, total: total.total, fin: total.definitiva })}</span>
            <a href="/" onClick={(e) => { e.preventDefault(); go('/') }}>{t('shared.mine')}</a>
          </p>
          <main>
            <Suspense fallback={null}>
              {tab === 'carpeta' && <Binder slots={slots} cards={data.cards} prefs={look} changePrefs={(p) => setLook((l) => ({ ...l, ...p }))} onOpen={() => {}} readOnly />}
              {tab === 'pendientes' && <Hunt slots={slots} cards={data.cards} />}
            </Suspense>
          </main>
        </>
      )}
    </>
  )
}
