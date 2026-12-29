import { useEffect, useState } from 'react'
import { exportFile, readFile } from './excel.js'
import { DEMO, createShare, deleteShare, explain, forget, getShare, removeAllAvatars, sb, shareUrl } from './store.js'
import { OPTIONS } from './model.js'
import { LANGS, t } from './i18n.js'
import { InstallSection } from './Install.jsx'

const PREVIEW = import.meta.env.MODE === 'preview'
const THEMES = ['auto', 'light', 'dark']

export default function Settings({ profile, user, cards, save, say, go, leave, canEdit, prefs, changePrefs, startTour }) {
  const [found, setFound] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [word, setWord] = useState('')

  const change = async (patch) => { if (!(await changePrefs(patch))) say(t('set.prefsFail')) }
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
    if (await save(found.cards)) { say(t('set.imported', { n: found.cards.length })); setFound(null) }
    setBusy(false)
  }
  const out = async () => { if (!DEMO) await sb.auth.signOut({ scope: 'local' }); leave() }
  const remove = async () => {
    setBusy(true); setError('')
    if (!DEMO) {
      // Las fotos están en Storage, fuera de la base de datos: se borran antes que la cuenta.
      if (profile) await removeAllAvatars()
      const { error: x } = await sb.rpc('delete_my_account')
      if (x) { setBusy(false); return say(t('set.deleteFail', { why: explain(x) })) }
      forget(user.id)
      await sb.auth.signOut({ scope: 'local' })
    }
    leave()
  }
  const word0 = t('set.deleteWord')
  return (
    <div className="settings">
      <h1>{t('set.title')}</h1>
      <section>
        <h2>{t('set.forms')}</h2>
        <p>{t('set.formsLead')}</p>
        <div className="options">
          {OPTIONS.map((o) => (
            <label key={o} className="switch">
              <input id={`opt-${o}`} type="checkbox" role="switch" checked={prefs[o] !== false} onChange={(e) => change({ [o]: e.target.checked })} />
              <span><b>{t(`opt.${o}`)}</b><small>{t(`opt.${o}.help`)}</small></span>
            </label>
          ))}
        </div>
      </section>
      <section>
        <h2>{t('set.look')}</h2>
        <LangPicker prefs={prefs} change={change} />
        <fieldset className="segmented">
          <legend>{t('set.theme')}</legend>
          {THEMES.map((th) => (
            <label key={th}><input type="radio" name="tema" value={th} checked={prefs.theme === th} onChange={() => change({ theme: th })} />{t(`theme.${th}`)}</label>
          ))}
        </fieldset>
      </section>
      <InstallSection />
      <section>
        <h2>{t('tour.title')}</h2>
        <p>{t('tour.lead')}</p>
        <button className="ghost" onClick={startTour}>{t('tour.open')}</button>
      </section>
      <section>
        <h2>{t('set.import')}</h2>
        <p>{t('set.importLead')}</p>
        <label className={`button ${busy || !canEdit ? 'off' : ''}`}>{busy ? t('busy') : t('set.pick')}
          <input id="excel" type="file" accept=".xlsx" onChange={pick} disabled={busy || !canEdit} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {found && (
          <div className="found" role="status">
            <p><b>{t('set.found', { n: found.cards.length })}</b>{found.unknown.length > 0 &&
              t('set.unknown', { n: found.unknown.length, list: found.unknown.slice(0, 5).join(', ') + (found.unknown.length > 5 ? '…' : '') })}</p>
            <button className="primary" onClick={apply} disabled={busy || !found.cards.length}>{t('set.doImport')}</button>
            <button className="ghost" onClick={() => setFound(null)}>{t('cancel')}</button>
          </div>
        )}
      </section>
      <Share canEdit={canEdit} say={say} />
      <section>
        <h2>{t('set.export')}</h2>
        <p>{t('set.exportLead')}</p>
        {PREVIEW ? <p className="soft">{t('set.previewNoDownload')}</p>
          : <button className="ghost" onClick={() => exportFile(cards).catch(() => say(t('set.exportFail')))}>{t('set.download')}</button>}
      </section>
      <section>
        <h2>{t('set.account')}</h2>
        <p>{DEMO ? t('set.demoAccount') : user.email}</p>
        <button className="ghost" onClick={out}>{DEMO ? t('set.leaveDemo') : t('set.signOut')}</button>
      </section>
      {!DEMO && (
        <section>
          <h2>{t('set.delete')}</h2>
          <p>{t('set.deleteLead')}</p>
          <label>{t('set.deleteConfirm')}
            <input id="confirmar" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
          </label>
          <button className="danger" disabled={word.trim().toUpperCase() !== word0 || busy || !canEdit} onClick={remove}>{t('set.deleteBtn')}</button>
        </section>
      )}
      <LegalLinks go={go} />
    </div>
  )
}

export const LangPicker = ({ prefs, change }) => (
  <fieldset className="segmented">
    <legend>{t('set.lang')}</legend>
    {LANGS.map(([l, name]) => (
      <label key={l} lang={l}><input type="radio" name="idioma" value={l} checked={prefs.lang === l} onChange={() => change({ lang: l })} />{name}</label>
    ))}
  </fieldset>
)

export const LegalLinks = ({ go }) => (
  <p className="legal-links">
    {[['/privacidad', 'legal.privacy'], ['/condiciones', 'legal.terms']].map(([p, k]) => <a key={p} href={p} onClick={(e) => { e.preventDefault(); go(p) }}>{t(k)}</a>)}
  </p>
)

// Compartir: crea un enlace de solo lectura, lo copia o lo comparte, y permite dejar de compartir.
function Share({ canEdit, say }) {
  const [token, setToken] = useState(undefined) // undefined: cargando; null: sin enlace
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (DEMO) return
    getShare().then(setToken, () => setFailed(true))
  }, [])
  const run = async (job) => {
    setBusy(true)
    try { await job() } catch (e) { say(t('share.fail', { why: explain(e) })) }
    setBusy(false)
  }
  const url = token && shareUrl(token)
  const copy = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Fundario', text: t('share.text'), url }); return } catch (e) { if (e?.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(url); say(t('share.copied')) } catch { say(t('share.copyFail')) }
  }
  return (
    <section>
      <h2>{t('share.title')}</h2>
      <p>{t('share.lead')}</p>
      {DEMO ? <p className="soft">{t('share.demo')}</p>
        : failed ? <p className="error">{t('share.schema')}</p>
        : token === undefined ? <p className="soft">{t('busy')}</p>
        : token ? (
          <div className="share">
            <input readOnly value={url} aria-label={t('share.link')} onFocus={(e) => e.target.select()} />
            <div className="share-actions">
              <button className="primary" onClick={copy}>{navigator.share ? t('share.send') : t('share.copy')}</button>
              <a className="ghost" href={url} target="_blank" rel="noreferrer">{t('share.open')}</a>
              <button className="ghost" disabled={busy || !canEdit} onClick={() => run(async () => { await deleteShare(); setToken(null); say(t('share.stopped')) })}>{t('share.stop')}</button>
            </div>
          </div>
        )
        : <button className="primary" disabled={busy || !canEdit} onClick={() => run(async () => setToken(await createShare()))}>{t('share.create')}</button>}
    </section>
  )
}
