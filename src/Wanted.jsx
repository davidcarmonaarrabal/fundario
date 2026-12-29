import { useMemo, useState } from 'react'
import { slotCard, slotState, wantOf } from './model.js'
import { slotName, t } from './i18n.js'
import { cardImage } from './tcgdex.js'
import Viewer from './Viewer.jsx'

// Las cartas concretas que busca otra persona, para saber qué cambiarle o regalarle.
export default function Wanted({ slots, cards }) {
  const [viewing, setViewing] = useState(null)
  const list = useMemo(() => slots.flatMap((s) => {
    const want = wantOf(slotCard(s, cards))
    return want ? [{ id: s.id, num: s.num, state: slotState(s, cards), name: slotName(s), image: want.image, caption: want.info }] : []
  }), [slots, cards])
  if (!list.length) return <p className="empty">{t('wanted.none')}</p>
  return (
    <div className="wanted-view">
      <p className="soft">{t('wanted.lead')}</p>
      <ul className="wanted-cards">
        {list.map((w, k) => (
          <li key={w.id}>
            <button onClick={() => setViewing(k)} aria-label={t('want.see', { name: w.name })}>
              <img src={cardImage(w.image)} alt="" width="245" height="337" loading="lazy" decoding="async" crossOrigin="anonymous" />
            </button>
            <strong>{w.name}</strong>
            {w.caption && <small>{w.caption}</small>}
            <span className={`wanted-why ${w.state}`}>{t(`wanted.${w.state}`)}</span>
          </li>
        ))}
      </ul>
      {viewing !== null && <Viewer list={list} start={viewing} close={() => setViewing(null)} />}
    </div>
  )
}
