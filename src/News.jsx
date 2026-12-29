import { useEffect, useState } from 'react'
import { friendsNews, loadFriend } from './store.js'
import { ITEMS, artOf, stateOf } from './model.js'
import { getLang, nameOf, t } from './i18n.js'
import Avatar from './Avatar.jsx'

const FIRST = 5
const PAGE = 9 // Cartas por página, de 3 en 3 como en una carpeta

// Hoy, ayer o la fecha. El día llega como AAAA-MM-DD, ya en la hora de quien mira.
export function dayLabel(day, lang, now = new Date()) {
  const [y, m, d] = day.split('-').map(Number)
  const ago = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 864e5)
  if (ago === 0 || ago === 1) return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-ago, 'day')
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d))
}

// Las cartas de una novedad: las conseguidas entre la primera y la última de ese día.
export function newsCards(cards, { first_at, last_at }) {
  const from = +new Date(first_at), to = +new Date(last_at)
  return ITEMS.filter(({ id }) => {
    const at = cards[id]?.obtained && cards[id].obtained_at ? +new Date(cards[id].obtained_at) : NaN
    return at >= from && at <= to
  })
}

// Novedades: qué cartas han conseguido tus amigos, por persona y día.
export default function News() {
  const [news, setNews] = useState(undefined) // undefined: cargando; null: falta actualizar la base de datos; false: error
  const [all, setAll] = useState(false)
  useEffect(() => {
    let on = true
    friendsNews().then((n) => on && setNews(n), () => on && setNews(false))
    return () => { on = false }
  }, [])
  if (news === null) return null
  return (
    <section>
      <h2>{t('news.title')}</h2>
      {news === undefined ? <p className="soft">{t('busy')}</p>
        : news === false ? <p className="error">{t('news.fail')}</p>
        : news.length === 0 ? <p className="soft">{t('news.none')}</p>
        : <ul className="people">{(all ? news : news.slice(0, FIRST)).map((n) => <Entry key={n.username + n.day} n={n} />)}</ul>}
      {!all && news?.length > FIRST && <button className="ghost" onClick={() => setAll(true)}>{t('news.more')}</button>}
    </section>
  )
}

function Entry({ n }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(undefined) // undefined: cargando; null: ya no se puede ver; false: error
  const day = dayLabel(n.day, getLang())
  const toggle = () => {
    setOpen(!open)
    if (open || data) return
    setData(undefined)
    loadFriend(n.username).then((d) => setData(d && { cards: d.cards, items: newsCards(d.cards, n) }), () => setData(false))
  }
  return (
    <li className="news">
      <div className="person">
        <Avatar profile={n} size={44} />
        <span className="news-text"><span><b>@{n.username}</b> {n.total === 1 ? t('news.one') : t('news.many', { n: n.total })}</span><small>{day}</small></span>
        <span className="person-actions">
          <button className={open ? 'ghost' : 'primary'} aria-expanded={open} aria-label={t(open ? 'news.hideLabel' : 'news.seeLabel', { name: '@' + n.username, day })} onClick={toggle}>{t(open ? 'news.hide' : 'news.see')}</button>
        </span>
      </div>
      {open && (data === undefined ? <p className="soft" role="status">{t('busy')}</p>
        : data === false ? <p className="error" role="alert">{t('news.fail')}</p>
        : !data?.items.length ? <p className="soft">{t('news.gone')}</p>
        : <Cards {...data} />)}
    </li>
  )
}

function Cards({ cards, items }) {
  const [page, setPage] = useState(0)
  const pages = Math.ceil(items.length / PAGE)
  return (
    <>
      <ul key={page} className="news-cards">
        {items.slice(page * PAGE, (page + 1) * PAGE).map((i, k) => {
          const card = cards[i.id], img = artOf(i, card)
          return (
            <li key={i.id} className={stateOf(card)} style={{ '--k': k }}>
              <span className="num">{String(i.num).padStart(4, '0')}</span>
              {img && <img className={card.tcg_image ? 'real' : ''} src={img} alt="" decoding="async" crossOrigin={card.tcg_image ? 'anonymous' : undefined} />}
              <b>{nameOf(i)}</b>
            </li>
          )
        })}
      </ul>
      {pages > 1 && (
        <div className="news-pages">
          <button className="ghost" aria-label={t('binder.prev')} disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>
          <span role="status">{t('binder.of', { p: page + 1, n: pages })}</span>
          <button className="ghost" aria-label={t('binder.next')} disabled={page === pages - 1} onClick={() => setPage(page + 1)}>›</button>
        </div>
      )}
    </>
  )
}
