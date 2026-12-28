import { useEffect, useMemo, useRef, useState } from 'react'
import { history } from './model.js'
import { getLang, t } from './i18n.js'

// Progreso en el tiempo: cuántas cartas tenías conseguidas y definitivas al final de cada mes.
// Una sola escala (número de casillas), dos líneas con su nombre al final, cruz y ficha al pasar el puntero,
// y la misma información en una tabla.
const H = 240, PAD = { t: 16, r: 120, b: 30, l: 40 }

function ticks(max) {
  if (max <= 4) return [...Array(max + 1).keys()]
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => max / s <= 4) || 1000
  const out = []
  for (let v = 0; v <= max; v += step) out.push(v)
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step)
  return out
}

export default function History({ slots, cards }) {
  const data = useMemo(() => history(slots, cards), [slots, cards])
  const box = useRef()
  const [w, setW] = useState(640)
  const [hover, setHover] = useState(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [data.months.length])

  const lang = getLang()
  const month = (k, long) => new Date(`${k}-15`).toLocaleDateString(lang, long ? { month: 'long', year: 'numeric' } : { month: 'short', year: '2-digit' })
  if (!data.months.length) {
    return (
      <section className="history">
        <h2>{t('hist.title')}</h2>
        <p className="soft">{data.undated ? t('hist.onlyUndated', { n: data.undated }) : t('hist.empty')}</p>
      </section>
    )
  }

  const n = data.months.length
  const yt = ticks(Math.max(1, data.got[n - 1]))
  const ymax = yt[yt.length - 1]
  const pw = w - PAD.l - PAD.r, ph = H - PAD.t - PAD.b
  const x = (i) => PAD.l + (n === 1 ? pw / 2 : (i / (n - 1)) * pw)
  const y = (v) => PAD.t + ph - (v / ymax) * ph
  const line = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const area = `${line(data.got)}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`
  // Etiquetas del eje x: las suficientes para que no se pisen (unos 70 px cada una).
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / 70))))
  // Nombres al final de cada línea, separados si quedan muy juntos.
  let ly = [y(data.got[n - 1]), y(data.fin[n - 1])]
  if (Math.abs(ly[0] - ly[1]) < 18) ly = ly[0] <= ly[1] ? [ly[0] - 9, ly[1] + 9] : [ly[0] + 9, ly[1] - 9]

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * w
    setHover(n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((px - PAD.l) / pw) * (n - 1)))))
  }
  const hv = hover ?? null

  return (
    <section className="history">
      <h2>{t('hist.title')}</h2>
      <ul className="legend" aria-hidden="true">
        <li className="got">{t('stats.got')}</li><li className="fin">{t('states.definitiva')}</li>
      </ul>
      <div className="chart" ref={box}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={t('hist.aria', { got: data.got[n - 1], fin: data.fin[n - 1], from: month(data.months[0], true) })}
          onPointerMove={pick} onPointerLeave={() => setHover(null)}>
          {yt.map((v) => (
            <g key={v} className="grid">
              <line x1={PAD.l} x2={PAD.l + pw} y1={y(v)} y2={y(v)} />
              <text x={PAD.l - 8} y={y(v)} dy="0.32em" textAnchor="end">{v}</text>
            </g>
          ))}
          {data.months.map((k, i) => (i % every === 0 || i === n - 1) && (
            <text key={k} className="axis" x={x(i)} y={H - 8} textAnchor={n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{month(k)}</text>
          ))}
          <path className="area got" d={area} />
          <path className="line got" d={line(data.got)} pathLength="1" />
          <path className="line fin" d={line(data.fin)} pathLength="1" />
          {n === 1 && <><circle className="dot got" cx={x(0)} cy={y(data.got[0])} r="5" /><circle className="dot fin" cx={x(0)} cy={y(data.fin[0])} r="5" /></>}
          <text className="end got" x={x(n - 1) + 10} y={ly[0]} dy="0.32em">{t('stats.got')} {data.got[n - 1]}</text>
          <text className="end fin" x={x(n - 1) + 10} y={ly[1]} dy="0.32em">{t('states.definitiva')} {data.fin[n - 1]}</text>
          {hv !== null && (
            <g className="cross">
              <line x1={x(hv)} x2={x(hv)} y1={PAD.t} y2={PAD.t + ph} />
              <circle className="dot got" cx={x(hv)} cy={y(data.got[hv])} r="5" />
              <circle className="dot fin" cx={x(hv)} cy={y(data.fin[hv])} r="5" />
            </g>
          )}
        </svg>
        {hv !== null && (
          <div className="tip" style={{ left: Math.min(w - 170, Math.max(0, x(hv) - 80)) }}>
            <b>{month(data.months[hv], true)}</b>
            <span className="got">{t('stats.got')}: {data.got[hv]}</span>
            <span className="fin">{t('states.definitiva')}: {data.fin[hv]}</span>
          </div>
        )}
      </div>
      {data.undated > 0 && <p className="soft">{data.undated === 1 ? t('hist.undated1') : t('hist.undated', { n: data.undated })}</p>}
      <details className="as-table">
        <summary>{t('hist.table')}</summary>
        <div className="table-wrap">
          <table className="stats">
            <thead><tr><th scope="col">{t('hist.month')}</th><th scope="col">{t('stats.got')}</th><th scope="col">{t('states.definitiva')}</th></tr></thead>
            <tbody>{data.months.map((k, i) => <tr key={k}><th scope="row">{month(k, true)}</th><td>{data.got[i]}</td><td>{data.fin[i]}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
