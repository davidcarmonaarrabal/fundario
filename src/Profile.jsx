import { useEffect, useRef, useState } from 'react'
import { DEMO, USERNAME, befriend, explain, removeAvatar, saveProfile, searchProfiles, unfriend, uploadAvatar, usernameTaken } from './store.js'
import { squarePhoto } from './photo.js'
import { t } from './i18n.js'
import Avatar from './Avatar.jsx'
import News from './News.jsx'

// Perfil: tu nombre de usuario y tu foto, tus amigos, las solicitudes y el buscador.
export default function Profile({ profile, setProfile, friends, reload, say, go, online }) {
  if (DEMO) return <div className="profile"><h1>{t('prof.title')}</h1><p className="soft">{t('prof.demo')}</p></div>
  if (profile === undefined) return <div className="profile"><h1>{t('prof.title')}</h1><p className="soft">{t('busy')}</p></div>
  if (profile === false) return <div className="profile"><h1>{t('prof.title')}</h1><p className="error">{t('prof.schema')}</p></div>
  return (
    <div className="profile">
      <h1>{t('prof.title')}</h1>
      <Me profile={profile} setProfile={setProfile} say={say} online={online} />
      {profile && <Friends friends={friends} reload={reload} say={say} go={go} online={online} />}
    </div>
  )
}

const name = (p) => p.display_name || p.username
const Person = ({ p, children }) => (
  <li className="person">
    <Avatar profile={p} size={44} />
    <span className="person-name"><b>{name(p)}</b><small>@{p.username}</small></span>
    <span className="person-actions">{children}</span>
  </li>
)

function Me({ profile, setProfile, say, online }) {
  const [form, setForm] = useState({ username: profile?.username || '', display_name: profile?.display_name || '' })
  const [free, setFree] = useState(null) // null: sin comprobar; true / false
  const [busy, setBusy] = useState(false)
  const file = useRef(null)
  const username = form.username.trim().toLowerCase()
  const changedName = username !== (profile?.username || '')
  const valid = USERNAME.test(username)
  const changed = changedName || form.display_name.trim() !== (profile?.display_name || '')

  // Mira si el nombre está libre mientras se escribe (con una pausa, para no preguntar a cada letra).
  useEffect(() => {
    setFree(null)
    if (!changedName || !valid) return
    const id = setTimeout(() => usernameTaken(username).then((taken) => setFree(!taken), () => {}), 400)
    return () => clearTimeout(id)
  }, [username, changedName, valid])

  const run = async (job, ok) => {
    setBusy(true)
    try { setProfile(await job()); if (ok) say(ok) } catch (e) { say(t('prof.fail', { why: explain(e) })) }
    setBusy(false)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!valid || free === false || !changed) return
    run(() => saveProfile(!!profile, { username, display_name: form.display_name.trim() || null }), t(profile ? 'prof.saved' : 'prof.created'))
  }
  const photo = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    let blob
    try { blob = await squarePhoto(f) } catch { return say(t('prof.photoBad')) }
    run(() => uploadAvatar(blob, profile.avatar_path), t('prof.photoSaved'))
  }
  const hint = !username ? t('prof.userHelp')
    : !valid ? t('prof.userBad')
    : !changedName ? t('prof.userMine')
    : free === null ? t('prof.checking')
    : free ? t('prof.userFree') : t('prof.userTaken')

  return (
    <section>
      {profile ? (
        <div className="me">
          <Avatar profile={profile} size={96} />
          <div>
            <p className="me-name"><b>{name(profile)}</b><span>@{profile.username}</span></p>
            <div className="me-actions">
              <button className="ghost" disabled={busy || !online} onClick={() => file.current.click()}>{t(profile.avatar_path ? 'prof.photoChange' : 'prof.photoAdd')}</button>
              {profile.avatar_path && <button className="ghost" disabled={busy || !online} onClick={() => run(() => removeAvatar(profile.avatar_path), t('prof.photoRemoved'))}>{t('prof.photoRemove')}</button>}
              <input ref={file} type="file" accept="image/*" hidden onChange={photo} />
            </div>
          </div>
        </div>
      ) : (
        <>
          <h2>{t('prof.pick')}</h2>
          <p>{t('prof.pickLead')}</p>
        </>
      )}
      <form className="me-form" onSubmit={submit}>
        <label>
          <span>{t('prof.username')}</span>
          <span className="handle"><span aria-hidden="true">@</span>
            <input value={form.username} maxLength={20} autoCapitalize="none" autoComplete="username" spellCheck="false" required
              aria-invalid={!!username && (!valid || free === false)} aria-describedby="user-hint"
              onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s/g, '_') })} />
          </span>
          <small id="user-hint" className={free === false || (username && !valid) ? 'error' : free ? 'ok' : 'soft'} aria-live="polite">{hint}</small>
        </label>
        <label>
          <span>{t('prof.display')}</span>
          <input value={form.display_name} maxLength={40} autoComplete="nickname" placeholder={t('prof.displayHelp')}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
        </label>
        <button className="primary" disabled={busy || !online || !changed || !valid || free === false}>{t(profile ? 'prof.save' : 'prof.create')}</button>
      </form>
    </section>
  )
}

function Friends({ friends, reload, say, go, online }) {
  const [query, setQuery] = useState('')
  const [found, setFound] = useState(null)
  const [busy, setBusy] = useState('')
  const [sure, setSure] = useState('')
  const list = friends || []
  const accepted = list.filter((f) => f.status === 'accepted')
  const incoming = list.filter((f) => f.status === 'pending' && !f.outgoing)
  const outgoing = list.filter((f) => f.status === 'pending' && f.outgoing)
  const byName = Object.fromEntries(list.map((f) => [f.username, f]))

  useEffect(() => {
    const q = query.trim()
    if (q.length < 3) { setFound(null); return }
    const id = setTimeout(() => searchProfiles(q).then(setFound, () => setFound([])), 300)
    return () => clearTimeout(id)
  }, [query])

  const act = async (who, job, ok) => {
    setBusy(who)
    try { await job(); await reload(); if (ok) say(ok) } catch (e) { say(t('friends.fail', { why: explain(e) })) }
    setBusy(''); setSure('')
  }
  const add = (p) => act(p.username, async () => {
    const st = await befriend(p.username)
    say(t(st === 'accepted' ? 'friends.nowFriends' : 'friends.sent', { name: name(p) }))
  })
  const open = (u) => go(`/amigos/${u}`)
  return (
    <>
      {incoming.length > 0 && (
        <section>
          <h2>{t('friends.requests')} <span className="count">{incoming.length}</span></h2>
          <ul className="people">
            {incoming.map((p) => (
              <Person key={p.username} p={p}>
                <button className="primary" disabled={!!busy || !online} onClick={() => add(p)}>{t('friends.accept')}</button>
                <button className="ghost" disabled={!!busy || !online} onClick={() => act(p.username, () => unfriend(p.username))}>{t('friends.decline')}</button>
              </Person>
            ))}
          </ul>
        </section>
      )}
      {accepted.length > 0 && <News key={accepted.map((f) => f.username).join()} />}
      <section>
        <h2>{t('friends.title')}</h2>
        {friends === null ? <p className="soft">{t('busy')}</p>
          : accepted.length === 0 ? <p className="soft">{t('friends.none')}</p>
          : (
            <ul className="people">
              {accepted.map((p) => (
                <Person key={p.username} p={p}>
                  <a className="primary button" href={`/amigos/${p.username}`} onClick={(e) => { e.preventDefault(); open(p.username) }}>{t('friends.see')}</a>
                  {sure === p.username
                    ? <button className="ghost danger" disabled={!!busy || !online} onClick={() => act(p.username, () => unfriend(p.username), t('friends.removed', { name: name(p) }))}>{t('friends.removeSure')}</button>
                    : <button className="ghost" disabled={!!busy || !online} onClick={() => setSure(p.username)}>{t('friends.remove')}</button>}
                </Person>
              ))}
            </ul>
          )}
        {outgoing.length > 0 && (
          <>
            <h3>{t('friends.sentList')}</h3>
            <ul className="people">
              {outgoing.map((p) => (
                <Person key={p.username} p={p}>
                  <span className="soft">{t('friends.waiting')}</span>
                  <button className="ghost" disabled={!!busy || !online} onClick={() => act(p.username, () => unfriend(p.username))}>{t('friends.cancel')}</button>
                </Person>
              ))}
            </ul>
          </>
        )}
      </section>
      <section>
        <h2>{t('friends.find')}</h2>
        <p>{t('friends.findLead')}</p>
        <label className="search-people">
          <span className="sr">{t('friends.find')}</span>
          <input type="search" value={query} placeholder={t('friends.findPh')} autoCapitalize="none" spellCheck="false" onChange={(e) => setQuery(e.target.value)} />
        </label>
        {found && (found.length === 0 ? <p className="soft">{t('friends.noMatch', { q: query.trim() })}</p> : (
          <ul className="people">
            {found.map((p) => {
              const rel = byName[p.username]
              return (
                <Person key={p.username} p={p}>
                  {rel?.status === 'accepted' ? <a className="ghost button" href={`/amigos/${p.username}`} onClick={(e) => { e.preventDefault(); open(p.username) }}>{t('friends.see')}</a>
                    : rel?.outgoing ? <span className="soft">{t('friends.waiting')}</span>
                    : <button className="primary" disabled={!!busy || !online} onClick={() => add(p)}>{t(rel ? 'friends.accept' : 'friends.add')}</button>}
                </Person>
              )
            })}
          </ul>
        ))}
      </section>
    </>
  )
}
