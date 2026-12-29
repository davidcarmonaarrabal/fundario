import { useState } from 'react'
import { install, mobile, snooze, snoozed, useInstall } from './install.js'
import { t } from './i18n.js'

const ShareIcon = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2" /></svg>
const Steps = ({ way }) => (
  <ol className="install-steps">
    <li>{way === 'ios' && <ShareIcon />} {t(`inst.${way}1`)}</li>
    <li>{t(`inst.${way}2`)}</li>
    <li>{t(`inst.${way}3`)}</li>
  </ol>
)

// Invitación a instalar la app: solo en el móvil, y solo si se puede y no se ha dicho «Ahora no» hace poco.
// En un Android sin botón de instalar no sale, porque puede ser que ya esté instalada.
export function InstallBanner() {
  const way = useInstall()
  const [hidden, setHidden] = useState(snoozed)
  const [steps, setSteps] = useState(false)
  if (!mobile || hidden || (way !== 'prompt' && way !== 'ios')) return null
  const later = () => { snooze(); setHidden(true) }
  return (
    <aside className="install" aria-label={t('inst.title')}>
      <img src="/icon-192.png" alt="" width="48" height="48" />
      <p><b>{t('inst.title')}</b><small>{t('inst.lead')}</small></p>
      {steps && <Steps way={way} />}
      <div className="install-actions">
        <button className="ghost" onClick={later}>{t(steps ? 'inst.ok' : 'inst.later')}</button>
        {!steps && <button className="primary" onClick={way === 'ios' ? () => setSteps(true) : async () => { if (!(await install())) later() }}>{t(way === 'ios' ? 'inst.how' : 'inst.do')}</button>}
      </div>
    </aside>
  )
}

// En Ajustes está siempre, mientras no se haya instalado.
export function InstallSection() {
  const way = useInstall()
  if (!way) return null
  return (
    <section>
      <h2>{t('inst.title')}</h2>
      <p>{t('inst.lead')}</p>
      {way === 'prompt' ? <button className="primary" onClick={install}>{t('inst.do')}</button> : <Steps way={way} />}
    </section>
  )
}
