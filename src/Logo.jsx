// El logo de Fundario: seis fundas, la mayoría llenas y una por llenar.
// Proporciones tomadas del icono: funda de 312 × 434 con esquinas de 42, muesca de radio 59 y 56 de separación.
const W = 312, H = 434, R = 42, N = 59, GAP = 56
const sleeve = `M${R} 0H${W / 2 - N}A${N} ${N} 0 0 0 ${W / 2 + N} 0H${W - R}A${R} ${R} 0 0 1 ${W} ${R}V${H - R}A${R} ${R} 0 0 1 ${W - R} ${H}H${R}A${R} ${R} 0 0 1 0 ${H - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z`
const SLEEVES = ['definitiva', 'mejorable', 'falta', 'mejorable', 'definitiva', 'definitiva']

export default function Logo({ className = '', title }) {
  return (
    <svg className={`mark ${className}`} viewBox={`-8 -8 ${3 * W + 2 * GAP + 16} ${2 * H + GAP + 16}`} role={title ? 'img' : undefined}
      aria-label={title} aria-hidden={title ? undefined : 'true'}>
      {SLEEVES.map((s, k) => (
        // La posición va en el grupo para que las animaciones puedan mover la funda sin pisarla.
        <g key={k} transform={`translate(${(k % 3) * (W + GAP)} ${Math.floor(k / 3) * (H + GAP)})`}>
          <path className={`m-${s}`} d={sleeve} style={{ '--k': k }} />
        </g>
      ))}
    </svg>
  )
}
