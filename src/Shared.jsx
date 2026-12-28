import { useEffect, useState } from 'react'
import { DEMO, loadShared } from './store.js'
import { t } from './i18n.js'
import Logo from './Logo.jsx'
import Collection, { VIEWS, useCollection } from './Collection.jsx'

// Colección compartida por enlace: la carpeta y los pendientes de otra persona, solo para mirar.
export default function Shared({ token, go }) {
  const [data, setData] = useState(undefined) // undefined: cargando; null: no existe; false: error
  const [tab, setTab] = useState('carpeta')
  useEffect(() => {
    if (DEMO) { setData(null); return }
    loadShared(token).then(setData, () => setData(false))
  }, [token])
  const { slots, total } = useCollection(data)

  return (
    <>
      <header className="bar">
        <a className="logo" href="/" onClick={(e) => { e.preventDefault(); go('/') }}><Logo /><span>Fundario</span></a>
        {data && (
          <nav aria-label={t('nav')} className="shared-nav">
            {VIEWS.map(([k, label]) => <a key={k} href={`#${k}`} aria-current={tab === k ? 'page' : undefined} onClick={(e) => { e.preventDefault(); setTab(k) }}><span>{t(label)}</span></a>)}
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
          <main><Collection data={data} slots={slots} view={tab} /></main>
        </>
      )}
    </>
  )
}
