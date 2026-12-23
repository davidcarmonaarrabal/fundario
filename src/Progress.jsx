import { useMemo } from 'react'
import { FORMS, GENS, ITEMS, stateOf, tally } from './model.js'

const pct = (n, t) => `${t ? Math.round((n / t) * 100) : 0} %`

export default function Progress({ cards }) {
  const { all, gens, forms, langs, sleeves } = useMemo(() => {
    const langs = {}
    let sleeves = 0
    for (const i of ITEMS) {
      const c = cards[i.id]
      if (c?.change_sleeve) sleeves++
      if (stateOf(c) === 'definitiva' && c.language) langs[c.language] = (langs[c.language] || 0) + 1
    }
    return {
      all: tally(ITEMS, cards), sleeves,
      gens: GENS.map((g) => [`Gen ${g}`, tally(ITEMS.filter((i) => i.gen === g), cards)]),
      forms: FORMS.map((f) => [f, tally(ITEMS.filter((i) => i.form === f), cards)]),
      langs: Object.entries(langs).sort((a, b) => b[1] - a[1]),
    }
  }, [cards])
  const have = all.definitiva + all.mejorable, top = langs[0]?.[1] || 1
  return (
    <div className="progress">
      <section className="total">
        <h1>{have === 0 ? 'Tu álbum está por estrenar' : have === all.total ? 'Álbum completo' : `Te faltan ${all.falta} de ${all.total}`}</h1>
        <div className="big" role="img" aria-label={`${all.definitiva} definitivas, ${all.mejorable} mejorables, ${all.falta} faltan`}>
          {['definitiva', 'mejorable', 'falta'].map((k) => <i key={k} className={k} style={{ flexGrow: all[k] }} />)}
        </div>
        <dl>
          <div className="definitiva"><dt>Definitivas</dt><dd>{all.definitiva}</dd></div>
          <div className="mejorable"><dt>Mejorables</dt><dd>{all.mejorable}</dd></div>
          <div className="falta"><dt>Faltan</dt><dd>{all.falta}</dd></div>
          <div><dt>Conseguidas</dt><dd>{pct(have, all.total)}</dd></div>
          <div><dt>Fundas por cambiar</dt><dd>{sleeves}</dd></div>
        </dl>
      </section>
      <section><h2>Por generación</h2><Bars rows={gens} /></section>
      <section><h2>Por forma</h2><Bars rows={forms} /></section>
      <section>
        <h2>Definitivas por idioma</h2>
        {langs.length ? (
          <ul className="bars">{langs.map(([l, n]) => <li key={l}><span>{l}</span><div className="track"><i className="lang" style={{ width: `${(n / top) * 100}%` }} /></div><b>{n}</b></li>)}</ul>
        ) : <p>Aparecerá cuando anotes el idioma de alguna carta definitiva.</p>}
      </section>
    </div>
  )
}

const Bars = ({ rows }) => (
  <ul className="bars">
    {rows.map(([name, t]) => (
      <li key={name} aria-label={`${name}: ${t.definitiva} definitivas, ${t.mejorable} mejorables, ${t.falta} faltan`}>
        <span>{name}</span>
        <div className="track">{['definitiva', 'mejorable'].map((k) => <i key={k} className={k} style={{ width: `${(t[k] / t.total) * 100}%` }} />)}</div>
        <b>{pct(t.definitiva + t.mejorable, t.total)}</b>
      </li>
    ))}
  </ul>
)
