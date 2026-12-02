import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badges, Delta, Streak } from '../components/ui'
import { PlayerTag } from '../components/PlayerTag'
import { useData } from '../data'
import { badgesFor } from '../lib/badges'

const BRACKETS = [
  { label: 'All', min: 1, max: 60 },
  { label: '1–19', min: 1, max: 19 },
  { label: '20–29', min: 20, max: 29 },
  { label: '30–39', min: 30, max: 39 },
  { label: '40–49', min: 40, max: 49 },
  { label: '50–59', min: 50, max: 59 },
  { label: '60', min: 60, max: 60 },
]

export default function Leaderboard() {
  const { players, playerMap, standings, events, matches } = useData()
  const [bracket, setBracket] = useState(0)
  const [showInactive, setShowInactive] = useState(false)

  const ranked = players
    .filter((p) => !p.retired)
    .map((p) => ({ p, s: standings.stats.get(p.id)! }))
    .sort((a, b) => b.s.rating - a.s.rating || b.s.wins - a.s.wins)
  const topId = ranked.find((r) => r.s.wins + r.s.losses > 0)?.p.id

  const { min, max } = BRACKETS[bracket]
  const rows = ranked.filter(
    ({ p, s }) => p.level >= min && p.level <= max && (showInactive || s.wins + s.losses > 0),
  )

  const live = events.find((e) => e.status === 'live')
  const recent = matches
    .filter((m) => m.winner && m.playedAt)
    .sort((a, b) => b.playedAt! - a.playedAt!)
    .slice(0, 8)

  return (
    <div className="grid-main">
      <section>
        {live && (
          <Link to={`/event/${live.id}`} className="live-banner">
            <span className="pulse" /> <strong>{live.name}</strong> is live now. Watch the duels →
          </Link>
        )}
        <div className="row-between">
          <h1>Leaderboard</h1>
          <label className="check">
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Show players without duels
          </label>
        </div>
        <div className="chips">
          {BRACKETS.map((b, i) => (
            <button key={b.label} className={`chip ${i === bracket ? 'on' : ''}`} onClick={() => setBracket(i)}>
              {b.label}
            </button>
          ))}
        </div>
        {rows.length === 0 ? (
          <p className="empty">No duels recorded yet. The campfire is waiting 🔥</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th className="num">Rating</th>
                  <th className="num">W–L</th>
                  <th className="num hide-sm">Win %</th>
                  <th className="num hide-sm">Streak</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, s }) => {
                  const games = s.wins + s.losses
                  return (
                    <tr key={p.id}>
                      <td className="rank">{ranked.findIndex((r) => r.p.id === p.id) + 1}</td>
                      <td>
                        <PlayerTag player={p} />
                      </td>
                      <td className="num strong">{s.rating}</td>
                      <td className="num">
                        {s.wins}–{s.losses}
                      </td>
                      <td className="num hide-sm">{games ? Math.round((s.wins / games) * 100) + '%' : '–'}</td>
                      <td className="num hide-sm">
                        <Streak s={s.streak} />
                      </td>
                      <td>
                        <Badges badges={badgesFor(s, p.id === topId)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint">
          Rating measures skill <em>relative to level</em>: beating someone far below you is worth almost nothing, and an
          upset against a higher level is worth a lot. <Link to="/about">How it works</Link>
        </p>
      </section>

      <aside>
        <h2>Latest duels</h2>
        {recent.length === 0 && <p className="muted">Nothing yet.</p>}
        <ul className="feed">
          {recent.map((m) => {
            const loser = m.winner === m.p1 ? m.p2 : m.p1
            const d = standings.deltas.get(m.id)
            const wd = d ? (m.winner === m.p1 ? d.p1Delta : d.p2Delta) : 0
            return (
              <li key={m.id}>
                <PlayerTag player={playerMap.get(m.winner!)} showLevel={false} /> <Delta d={wd} />
                <span className="muted"> defeated </span>
                <PlayerTag player={playerMap.get(loser)} showLevel={false} />
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}
