import { useState } from 'react'
import { DEMO, explain, sb, signInWithGoogle } from './store.js'
import { t } from './i18n.js'
import Logo from './Logo.jsx'
import { LangPicker, LegalLinks } from './Settings.jsx'

const SAMPLE = ['definitiva', 'definitiva', 'mejorable', 'mejorable', 'falta', 'definitiva', 'definitiva', 'mejorable', 'falta']

// Pone los enlaces legales en un texto traducido: <a>…</a> son las condiciones y <b>…</b> la privacidad.
const withLinks = (text) => text.split(/(<[ab]>.*?<\/[ab]>)/).map((part, k) => {
  const m = part.match(/^<([ab])>(.*)<\/[ab]>$/)
  if (!m) return part
  return <a key={k} href={m[1] === 'a' ? '/condiciones' : '/privacidad'} target="_blank" rel="noreferrer">{m[2]}</a>
})

export default function Auth({ go, demo, prefs, changePrefs }) {
  const [mode, setMode] = useState('in')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const swap = (m) => { setMode(m); setMsg(null) }

  const google = async () => {
    setBusy(true); setMsg(null)
    const { error } = await signInWithGoogle()
    if (error) { setMsg({ text: explain(error) }); setBusy(false) }
  }
  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.target), email = f.get('email').trim(), password = f.get('password')
    setBusy(true); setMsg(null)
    try {
      const r = mode === 'in' ? await sb.auth.signInWithPassword({ email, password })
        : mode === 'up' ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin, data: { prefs } } })
          : await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
      if (r.error) throw r.error
      if (mode === 'up' && !r.data.session) setMsg({ ok: true, text: t('auth.checkMail') })
      if (mode === 'reset') setMsg({ ok: true, text: t('auth.resetSent') })
    } catch (x) { setMsg({ text: explain(x) }) }
    setBusy(false)
  }
  return (
    <div className="welcome">
      <section className="pitch">
        <p className="logo"><Logo /><span>Fundario</span></p>
        <h1>{t('auth.pitchTitle')}</h1>
        <p>{t('auth.pitch')}</p>
        <ul className="pockets demo" aria-hidden="true">{SAMPLE.map((s, k) => <li key={k} className={`pocket ${s}${s === 'falta' ? '' : ` from-falta to-${s}`}`} style={{ '--k': k }} />)}</ul>
      </section>
      <section className="door">
        <LangPicker prefs={prefs} change={changePrefs} />
        {DEMO ? (
          <>
            <h2>{t('auth.demoTitle')}</h2>
            <p>{t('auth.demoLead')}</p>
            <button className="primary" onClick={demo}>{t('auth.demoBtn')}</button>
          </>
        ) : (
          <>
            {mode !== 'reset' && (
              <div className="google">
                <button type="button" className="google-btn" onClick={google} disabled={busy}>
                  <svg viewBox="0 0 48 48" aria-hidden="true" width="20" height="20"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" /><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" /></svg>
                  {t('auth.google')}
                </button>
                <small>{withLinks(t('auth.googleTerms'))}</small>
                <p className="or">{t('auth.or')}</p>
              </div>
            )}
            <form onSubmit={submit} key={mode}>
              <h2>{t(`auth.${mode}`)}</h2>
              <label>{t('auth.email')}<input id="email" name="email" type="email" autoComplete="email" required /></label>
              {mode !== 'reset' && (
                <label>{t('auth.password')}
                  <input id="password" name="password" type="password" required minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
                  {mode === 'up' && <small>{t('auth.min')}</small>}
                </label>
              )}
              {mode === 'up' && (
                <label className="check"><input id="acepto" type="checkbox" required />
                  <span>{withLinks(t('auth.accept'))}</span>
                </label>
              )}
              {msg && <p className={msg.ok ? 'ok' : 'error'} role="alert">{msg.text}</p>}
              <button className="primary" disabled={busy}>{busy ? t('busy') : t(`auth.${mode}Btn`)}</button>
              <p className="swap">
                {mode === 'in' && <><button type="button" onClick={() => swap('up')}>{t('auth.toUp')}</button><button type="button" onClick={() => swap('reset')}>{t('auth.toReset')}</button></>}
                {mode !== 'in' && <button type="button" onClick={() => swap('in')}>{t('auth.toIn')}</button>}
              </p>
            </form>
          </>
        )}
        <LegalLinks go={go} />
      </section>
    </div>
  )
}

export function NewPassword({ done }) {
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const { error } = await sb.auth.updateUser({ password: new FormData(e.target).get('password') })
    if (error) setMsg(explain(error)); else done()
  }
  return (
    <main className="solo"><form onSubmit={submit}>
      <h1>{t('auth.newPass')}</h1>
      <label>{t('auth.password')}<input id="nueva" name="password" type="password" minLength={8} required autoComplete="new-password" /><small>{t('auth.min')}</small></label>
      {msg && <p className="error" role="alert">{msg}</p>}
      <button className="primary">{t('auth.newPassBtn')}</button>
    </form></main>
  )
}
