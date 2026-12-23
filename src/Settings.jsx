import { useState } from 'react'
import { exportFile, readFile } from './excel.js'
import { DEMO, explain, forget, sb } from './store.js'

const PREVIEW = import.meta.env.MODE === 'preview'

export default function Settings({ user, cards, save, say, go, leave, canEdit }) {
  const [found, setFound] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [word, setWord] = useState('')

  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError(''); setFound(null); setBusy(true)
    try { setFound(await readFile(file)) } catch (x) { setError(x.message) }
    setBusy(false)
  }
  const apply = async () => {
    setBusy(true)
    if (await save(found.cards)) { say(`${found.cards.length} fichas importadas`); setFound(null) }
    setBusy(false)
  }
  const out = async () => { if (!DEMO) await sb.auth.signOut({ scope: 'local' }); leave() }
  const remove = async () => {
    setBusy(true); setError('')
    if (!DEMO) {
      const { error: x } = await sb.rpc('delete_my_account')
      if (x) { setBusy(false); return say(`No se ha borrado la cuenta. ${explain(x)}`) }
      forget(user.id)
      await sb.auth.signOut({ scope: 'local' })
    }
    leave()
  }
  return (
    <div className="settings">
      <h1>Ajustes</h1>
      <section>
        <h2>Importar un Excel</h2>
        <p>Usa un archivo con la hoja «Colección». Las cartas que tengan datos en el Excel sustituirán a las del álbum; las demás no cambian.</p>
        <label className={`button ${busy || !canEdit ? 'off' : ''}`}>{busy ? 'Un momento…' : 'Elegir archivo'}
          <input id="excel" type="file" accept=".xlsx" onChange={pick} disabled={busy || !canEdit} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {found && (
          <div className="found" role="status">
            <p><b>{found.cards.length} fichas listas para importar.</b>{found.unknown.length > 0 && ` No reconozco ${found.unknown.length}: ${found.unknown.slice(0, 5).join(', ')}${found.unknown.length > 5 ? '…' : ''}`}</p>
            <button className="primary" onClick={apply} disabled={busy || !found.cards.length}>Importar</button>
            <button className="ghost" onClick={() => setFound(null)}>Cancelar</button>
          </div>
        )}
      </section>
      <section>
        <h2>Exportar a Excel</h2>
        <p>Una copia de todo tu álbum, que puedes volver a importar.</p>
        {PREVIEW ? <p className="soft">Disponible al publicar la app; esta vista previa no permite descargas.</p>
          : <button className="ghost" onClick={() => exportFile(cards).catch(() => say('No se ha podido crear el Excel.'))}>Descargar Excel</button>}
      </section>
      <section>
        <h2>Tu cuenta</h2>
        <p>{user.email}</p>
        <button className="ghost" onClick={out}>{DEMO ? 'Salir y borrar la demo' : 'Cerrar sesión'}</button>
      </section>
      {!DEMO && (
        <section>
          <h2>Borrar la cuenta</h2>
          <p>Se borran para siempre tu cuenta y todas tus fichas. Descarga antes el Excel si quieres conservarlas.</p>
          <label>Escribe BORRAR para confirmar
            <input id="confirmar" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
          </label>
          <button className="danger" disabled={word.trim().toUpperCase() !== 'BORRAR' || busy || !canEdit} onClick={remove}>Borrar mi cuenta</button>
        </section>
      )}
      <LegalLinks go={go} />
    </div>
  )
}

export const LegalLinks = ({ go }) => (
  <p className="legal-links">
    {[['/privacidad', 'Privacidad'], ['/condiciones', 'Condiciones']].map(([p, t]) => <a key={p} href={p} onClick={(e) => { e.preventDefault(); go(p) }}>{t}</a>)}
  </p>
)
