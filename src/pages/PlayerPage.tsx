import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArmoryLink, PlayerTag, classColor } from '../components/PlayerTag'
import { Badges, Delta, Sparkline, Streak } from '../components/ui'
import { RATING } from '../config'
import { api, useData } from '../data'
import { badgesFor } from '../lib/badges'
import { PlayerForm } from './Players'

export default function PlayerPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { playerMap, standings, events, players, isAdmin, matches } = useData()
  const [editing, setEditing] = useState(false)
  const p = playerMap.get(id!)
  if (!p) return <p className="empty">Player not found.</p>

  const s = standings.stats.get(p.id)!
  const games = s.wins + s.losses
  const topId = players
    .filter((x) => !x.retired && (standings.stats.get(x.id)?.history.length ?? 0) > 0)
    .sort((a, b) => standings.stats.get(b.id)!.rating - standings.stats.get(a.id)!.rating)[0]?.id
  const eventName = new Map(events.map((e) => [e.id, e.name]))

  // Head-to-head records
  const h2h = new Map<string, { w: number; l: number }>()
  for (const h of s.history) {
    const r = h2h.get(h.opponent) ?? { w: 0, l: 0 }
    if (h.won) r.w++
    else r.l++
    h2h.set(h.opponent, r)
  }
  const rivals = [...h2h.entries()].sort((a, b) => b[1].w + b[1].l - (a[1].w + a[1].l)).slice(0, 6)

  async function del() {
    const n = matches.filter((m) => m.p1 === p!.id || m.p2 === p!.id).length
    if (n > 0) {
      alert(`${p!.name} has ${n} duels on record. Mark them as retired instead so history stays intact.`)
      return
    }
    if (confirm(`Delete ${p!.name}?`)) {
      await api.deletePlayer(p!.id)
      nav('/players')
    }
  }

  return (
    <section>
      <div className="player-head" style={{ borderColor: classColor(p) }}>
        <div>
          <h1>
            <PlayerTag player={p} link={false} showLevel={false} />
          </h1>
          <div className="muted">
            Level {p.level} {p.race} {p.cls}
            {p.retired && ' · retired'}
            {p.note && ` · ${p.note}`}
          </div>
          <Badges badges={badgesFor(s, p.id === topId)} />
        </div>
        <div className="head-actions">
          <ArmoryLink player={p} />
          {isAdmin && (
            <>
              <button className="btn" onClick={() => setEditing(!editing)}>
                Edit
              </button>
              <button className="btn danger" onClick={del}>
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {editing && <PlayerForm initial={p} onDone={() => setEditing(false)} />}

      <div className="stats">
        <Stat label="Rating" value={s.rating} sub={games < RATING.provisionalGames ? 'provisional' : undefined} />
        <Stat label="Peak" value={s.peak} />
        <Stat label="Record" value={`${s.wins}–${s.losses}`} />
        <Stat label="Win %" value={games ? `${Math.round((s.wins / games) * 100)}%` : '–'} />
        <Stat label="Streak" value={<Streak s={s.streak} />} sub={`best W${s.bestStreak}`} />
        <Stat label="Giant slays" value={s.giantSlays} />
      </div>

      <h2>Rating history</h2>
      <Sparkline values={[RATING.start, ...s.history.map((h) => h.after)]} />

      {rivals.length > 0 && (
        <>
          <h2>Rivals</h2>
          <div className="chips">
            {rivals.map(([oid, r]) => (
              <span key={oid} className="chip static">
                <PlayerTag player={playerMap.get(oid)} showLevel={false} /> {r.w}–{r.l}
              </span>
            ))}
          </div>
        </>
      )}

      <h2>Duels</h2>
      {s.history.length === 0 && <p className="muted">No duels yet.</p>}
      <ul className="feed">
        {[...s.history].reverse().map((h) => (
          <li key={h.matchId}>
            <span className={h.won ? 'up strong' : 'down strong'}>{h.won ? 'W' : 'L'}</span>{' '}
            <span className="muted">vs</span> <PlayerTag player={playerMap.get(h.opponent)} showLevel={false} />{' '}
            <span className="muted small">
              ({h.myLevel} vs {h.oppLevel})
            </span>{' '}
            <Delta d={h.after - h.before} />{' '}
            <Link className="muted small" to={`/event/${h.eventId}`}>
              {eventName.get(h.eventId) ?? ''}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="stat card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="muted small">{sub}</div>}
    </div>
  )
}
