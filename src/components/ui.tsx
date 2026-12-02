import type { Badge } from '../lib/badges'

export function Badges({ badges }: { badges: Badge[] }) {
  if (!badges.length) return null
  return (
    <span className="badges">
      {badges.map((b) => (
        <span key={b.label} className="badge" title={`${b.label}: ${b.title}`}>
          {b.icon}
        </span>
      ))}
    </span>
  )
}

/** Horizontal bar showing p1's chance of winning. */
export function OddsBar({ chance }: { chance: number }) {
  const pct = Math.round(chance * 100)
  const label = pct >= 97 ? 'stomp' : pct <= 3 ? 'stomp' : pct >= 40 && pct <= 60 ? 'coin flip' : ''
  return (
    <div className="odds" title={`${pct}% – ${100 - pct}% predicted`}>
      <div className="odds-fill" style={{ width: `${pct}%` }} />
      <span className="odds-label">
        {pct}% · {100 - pct}%{label && ` · ${label}`}
      </span>
    </div>
  )
}

export function Delta({ d }: { d: number }) {
  return <span className={d > 0 ? 'up' : d < 0 ? 'down' : 'muted'}>{d > 0 ? `+${d}` : d}</span>
}

export function Streak({ s }: { s: number }) {
  if (!s) return <span className="muted">–</span>
  return <span className={s > 0 ? 'up' : 'down'}>{s > 0 ? `W${s}` : `L${-s}`}</span>
}

/** Tiny rating-over-time chart. */
export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <p className="muted">Not enough duels for a chart yet.</p>
  const w = 600
  const h = 140
  const pad = 8
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const x = (i: number) => pad + (i / (values.length - 1)) * (w - pad * 2)
  const y = (v: number) => h - pad - ((v - min) / span) * (h - pad * 2)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Rating history">
      <path d={`${d} L${x(values.length - 1)},${h} L${x(0)},${h} Z`} className="spark-area" />
      <path d={d} className="spark-line" />
      <text x={pad} y={14} className="spark-text">
        {max}
      </text>
      <text x={pad} y={h - 4} className="spark-text">
        {min}
      </text>
    </svg>
  )
}
