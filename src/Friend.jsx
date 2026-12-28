import { useEffect, useState } from 'react'
import { loadFriend } from './store.js'
import { t } from './i18n.js'
import Avatar from './Avatar.jsx'
import Collection, { VIEWS, useCollection } from './Collection.jsx'

// La colección de un amigo, solo para mirar. Sin amistad aceptada la base de datos no devuelve nada.
export default function Friend({ username, go }) {
  const [data, setData] = useState(undefined) // undefined: cargando; null: no se puede ver; false: error
  const [view, setView] = useState('carpeta')
  useEffect(() => { setData(undefined); loadFriend(username).then(setData, () => setData(false)) }, [username])
  const { slots, total } = useCollection(data)
  const back = <a className="back" href="/perfil" onClick={(e) => { e.preventDefault(); go('/perfil') }}>{t('friend.back')}</a>

  if (data === undefined) return <div className="friend">{back}<p className="soft" role="status">{t('shared.loading')}</p></div>
  if (!data) return (
    <div className="friend solo">
      {back}
      <h1>{t(data === false ? 'shared.errorTitle' : 'friend.goneTitle')}</h1>
      <p>{t(data === false ? 'shared.error' : 'friend.gone')}</p>
    </div>
  )
  const p = data.profile
  return (
    <div className="friend">
      {back}
      <header className="friend-head">
        <Avatar profile={p} size={64} />
        <div>
          <h1>{p.display_name || p.username}</h1>
          <p className="soft">@{p.username}</p>
          <p>{t('friend.summary', { have: total.mejorable + total.definitiva, total: total.total, fin: total.definitiva })}</p>
        </div>
      </header>
      <div className="chips friend-views" role="group" aria-label={t('friend.views')}>
        {VIEWS.map(([k, label]) => (
          <button key={k} aria-pressed={view === k} onClick={() => setView(k)}>{t(label)}</button>
        ))}
      </div>
      <Collection key={username} data={data} slots={slots} view={view} />
    </div>
  )
}
