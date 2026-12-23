import { useState } from 'react'
import { DEMO, explain, sb } from './store.js'
import { LegalLinks } from './Settings.jsx'

const COPY = {
  in: ['Entra en tu álbum', 'Entrar'], up: ['Crea tu álbum', 'Crear cuenta'], reset: ['Recupera tu contraseña', 'Enviar enlace'],
}
const SAMPLE = ['definitiva', 'definitiva', 'mejorable', 'mejorable', 'falta', 'definitiva', 'definitiva', 'mejorable', 'falta']

export default function Auth({ go, demo }) {
  const [mode, setMode] = useState('in')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const swap = (m) => { setMode(m); setMsg(null) }

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.target), email = f.get('email').trim(), password = f.get('password')
    setBusy(true); setMsg(null)
    try {
      const r = mode === 'in' ? await sb.auth.signInWithPassword({ email, password })
        : mode === 'up' ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } })
          : await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
      if (r.error) throw r.error
      if (mode === 'up' && !r.data.session) setMsg({ ok: true, text: 'Revisa tu correo y abre el enlace para confirmar la cuenta. Si ya tenías una, entra con tu contraseña.' })
      if (mode === 'reset') setMsg({ ok: true, text: 'Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña.' })
    } catch (x) { setMsg({ text: explain(x) }) }
    setBusy(false)
  }
  return (
    <div className="welcome">
      <section className="pitch">
        <p className="logo">Fundario</p>
        <h1>Tu colección de cartas, funda a funda</h1>
        <p>Marca las que tienes, las que quieres mejorar y las que te faltan. En el móvil y en el ordenador.</p>
        <ul className="pockets demo" aria-hidden="true">{SAMPLE.map((s, k) => <li key={k} className={`pocket ${s}`} />)}</ul>
      </section>
      <section className="door">
        {DEMO ? (
          <>
            <h2>Prueba el álbum</h2>
            <p>Es una demo sin cuentas. Lo que marques se guarda solo en este navegador.</p>
            <button className="primary" onClick={demo}>Abrir la demo</button>
          </>
        ) : (
          <form onSubmit={submit} key={mode}>
            <h2>{COPY[mode][0]}</h2>
            <label>Correo<input id="email" name="email" type="email" autoComplete="email" required /></label>
            {mode !== 'reset' && (
              <label>Contraseña
                <input id="password" name="password" type="password" required minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
                {mode === 'up' && <small>8 caracteres o más.</small>}
              </label>
            )}
            {mode === 'up' && (
              <label className="check"><input id="acepto" type="checkbox" required />
                <span>Tengo 14 años o más y acepto las <a href="/condiciones" target="_blank" rel="noreferrer">condiciones</a> y la <a href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.</span>
              </label>
            )}
            {msg && <p className={msg.ok ? 'ok' : 'error'} role="alert">{msg.text}</p>}
            <button className="primary" disabled={busy}>{busy ? 'Un momento…' : COPY[mode][1]}</button>
            <p className="swap">
              {mode === 'in' && <><button type="button" onClick={() => swap('up')}>Crear una cuenta</button><button type="button" onClick={() => swap('reset')}>He olvidado la contraseña</button></>}
              {mode !== 'in' && <button type="button" onClick={() => swap('in')}>Ya tengo cuenta</button>}
            </p>
          </form>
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
      <h1>Elige una contraseña nueva</h1>
      <label>Contraseña<input id="nueva" name="password" type="password" minLength={8} required autoComplete="new-password" /><small>8 caracteres o más.</small></label>
      {msg && <p className="error" role="alert">{msg}</p>}
      <button className="primary">Guardar y entrar</button>
    </form></main>
  )
}
