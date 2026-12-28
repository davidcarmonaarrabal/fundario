import { useMemo } from 'react'
import { GENS, OPTIONS, TEXT, slotCard, slotState, tally } from './model.js'
import { formName, t } from './i18n.js'
import { Meter } from './Album.jsx'
import History from './History.jsx'

const pct = (n, total) => `${total ? Math.round((n / total) * 100) : 0} %`

// Cuenta las cartas definitivas por el valor de un campo (idioma, era…), de más a menos.
function countBy(slots, cards, field) {
  const out = {}
  for (const s of slots) {
    const c = slotCard(s, cards)
    if (slotState(s, cards) === 'definitiva' && c[field]) out[c[field]] = (out[c[field]] || 0) + 1
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1])
}

export default function Progress({ slots, cards, prefs }) {
  const data = useMemo(() => {
    let sleeves = 0, noLang = 0
    for (const s of slots) {
      const c = slotCard(s, cards)
      if (!c) continue
      if (c.change_sleeve) sleeves++
      if (!c.language && Object.keys(TEXT).some((k) => k !== 'notes' && c[k])) noLang++
    }
    const forms = [...new Set(slots.map((s) => s.form))]
    return {
      all: tally(slots, cards), sleeves, noLang,
      gens: GENS.map((g) => [t('album.gen', { g }), tally(slots.filter((s) => s.gen === g), cards)]),
      forms: forms.map((f) => [formName(f), tally(slots.filter((s) => s.form === f), cards)]),
      langs: countBy(slots, cards, 'language'),
      eras: countBy(slots, cards, 'era'),
    }
  }, [slots, cards, prefs.lang])
  const { all } = data
  const have = all.definitiva + all.mejorable
  const on = OPTIONS.filter((o) => prefs[o] !== false).map((o) => t(`opt.${o}`).toLowerCase())
  return (
    <div className="progress">
      <section className="total">
        <h1>{have === 0 ? t('stats.empty') : all.falta === 0 ? t('stats.full') : t('stats.left', { n: all.falta, t: all.total })}</h1>
        <div className="big" role="img" aria-label={t('stats.big', { d: all.definitiva, m: all.mejorable, f: all.falta })}>
          {['definitiva', 'mejorable', 'falta'].map((k) => <i key={k} className={k} style={{ flexGrow: all[k] }} />)}
        </div>
        <dl>
          <div><dt>{t('stats.total')}</dt><dd>{all.total}</dd></div>
          <div className="definitiva"><dt>{t('states.definitiva')}</dt><dd>{all.definitiva}</dd></div>
          <div className="mejorable"><dt>{t('states.mejorable')}</dt><dd>{all.mejorable}</dd></div>
          <div className="falta"><dt>{t('states.falta')}</dt><dd>{all.falta}</dd></div>
          <div><dt>{t('stats.got')}</dt><dd>{pct(have, all.total)}</dd></div>
          <div><dt>{t('stats.sleeves')}</dt><dd>{data.sleeves}</dd></div>
          <div><dt>{t('stats.noLang')}</dt><dd>{data.noLang}</dd></div>
        </dl>
        <p className="soft">{on.length ? t('stats.counting', { list: on.join(', ') }) : t('stats.onlyBase')}</p>
      </section>
      <History slots={slots} cards={cards} />
      <section><h2>{t('stats.byGen')}</h2><Table head={t('stats.gen')} rows={data.gens} total={all} /></section>
      <section><h2>{t('stats.byForm')}</h2><Table head={t('stats.form')} rows={data.forms} /></section>
      <section><h2>{t('stats.byLang')}</h2><Ranking rows={data.langs} empty={t('stats.langEmpty')} /></section>
      <section><h2>{t('stats.byEra')}</h2><Ranking rows={data.eras} empty={t('stats.eraEmpty')} /></section>
    </div>
  )
}

const Table = ({ head, rows, total }) => (
  <div className="table-wrap">
    <table className="stats">
      <thead>
        <tr><th scope="col">{head}</th><th scope="col">{t('state.definitiva')}</th><th scope="col">{t('state.mejorable')}</th>
          <th scope="col">{t('state.falta')}</th><th scope="col">{t('stats.total')}</th><th scope="col">{t('stats.pctGot')}</th><th scope="col">{t('stats.pctFinal')}</th></tr>
      </thead>
      <tbody>
        {rows.map(([name, r]) => <Row key={name} name={name} r={r} />)}
      </tbody>
      {total && <tfoot><Row name={t('stats.total')} r={total} /></tfoot>}
    </table>
  </div>
)

const Row = ({ name, r }) => (
  <tr>
    <th scope="row">{name}<Meter t={r} /></th>
    <td className="definitiva">{r.definitiva}</td><td className="mejorable">{r.mejorable}</td><td className="falta">{r.falta}</td>
    <td>{r.total}</td><td>{pct(r.definitiva + r.mejorable, r.total)}</td><td>{pct(r.definitiva, r.total)}</td>
  </tr>
)

const Ranking = ({ rows, empty }) => {
  if (!rows.length) return <p className="soft">{empty}</p>
  const top = rows[0][1]
  return (
    <ul className="bars">
      {rows.map(([l, n]) => <li key={l}><span>{l}</span><div className="track"><i className="lang" style={{ width: `${(n / top) * 100}%` }} /></div><b>{n}</b></li>)}
    </ul>
  )
}
