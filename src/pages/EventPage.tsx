import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PlayerTag, classColor } from '../components/PlayerTag'
import { Delta, OddsBar } from '../components/ui'
import { RATING } from '../config'
import { api, useData } from '../data'
import { expectedScore } from '../lib/elo'
import { balancedPairings, randomPairings, type PairingResult } from '../lib/matchmaking'
import type { EventStatus, Match } from '../types'
import { STATUS_LABEL } from './Events'

export default function EventPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { events, players, playerMap, matches, standings, isAdmin } = useData()
  const [proposal, setProposal] = useState<PairingResult | null>(null)
  const [manual, setManual] = useState({ p1: '', p2: '' })
  const [editSignups, setEditSignups] = useState(false)

  const ev = events.find((e) => e.id === id)
  const eventMatches = useMemo(
    () => matches.filter((m) => m.eventId === id).sort((a, b) => a.round - b.round || a.createdAt - b.createdAt),
    [matches, id],
  )
  if (!ev) return <p className="empty">Event not found.</p>

  const participantIds = Object.keys(ev.participants ?? {}).filter((pid) => playerMap.has(pid))
  const participants = participantIds
    .map((pid) => playerMap.get(pid)!)
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name))
  const ratings = new Map([...standings.stats].map(([pid, s]) => [pid, s.rating]))
  const nextRound = (eventMatches.at(-1)?.round ?? 0) + 1
  const rating = (pid: string) => ratings.get(pid) ?? RATING.start
  const level = (pid: string) => playerMap.get(pid)?.level ?? 1

  // Event standings
  const table = new Map<string, { w: number; l: number; pts: number }>()
  for (const pid of participantIds) table.set(pid, { w: 0, l: 0, pts: 0 })
  for (const m of eventMatches) {
    if (!m.winner) continue
    const d = standings.deltas.get(m.id)
    for (const [pid, delta] of [
      [m.p1, d?.p1Delta ?? 0],
      [m.p2, d?.p2Delta ?? 0],
    ] as const) {
      const r = table.get(pid) ?? { w: 0, l: 0, pts: 0 }
      if (m.winner === pid) r.w++
      else r.l++
      r.pts += delta
      table.set(pid, r)
    }
  }
  const eventTable = [...table.entries()]
    .filter(([, r]) => r.w + r.l > 0)
    .sort((a, b) => b[1].w - a[1].w || b[1].pts - a[1].pts)

  const rounds = new Map<number, Match[]>()
  for (const m of eventMatches) rounds.set(m.round, [...(rounds.get(m.round) ?? []), m])

  const setStatus = (status: EventStatus) => api.updateEvent(ev.id, { status })
  const propose = (kind: 'balanced' | 'chaos') =>
    setProposal(
      kind === 'balanced'
        ? balancedPairings(participantIds, playerMap, ratings, eventMatches, matches)
        : randomPairings(participantIds, playerMap, ratings),
    )
  async function confirmRound() {
    if (!proposal) return
    await api.addMatches(ev!.id, nextRound, proposal.pairs)
    setProposal(null)
    if (ev!.status === 'upcoming') await setStatus('live')
  }
  async function addManual() {
    if (!manual.p1 || !manual.p2 || manual.p1 === manual.p2) return
    await api.addMatches(ev!.id, Math.max(1, nextRound - 1), [manual])
    setManual({ p1: '', p2: '' })
  }
  async function delEvent() {
    if (confirm(`Delete "${ev!.name}" and all ${eventMatches.length} of its duels? This cannot be undone.`)) {
      await api.deleteEvent(ev!.id, matches)
      nav('/events')
    }
  }

  const activePlayers = players
    .filter((p) => !p.retired)
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name))

  return (
    <section>
      <div className="row-between">
        <div>
          <h1>{ev.name}</h1>
          <div className="muted">
            {ev.date} · <span className={`status ${ev.status}`}>{STATUS_LABEL[ev.status]}</span>
          </div>
        </div>
        {isAdmin && (
          <div className="head-actions">
            <select value={ev.status} onChange={(e) => setStatus(e.target.value as EventStatus)}>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button className="btn danger" onClick={delEvent}>
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="grid-main">
        <div>
          {/* ---------------- Participants ---------------- */}
          <div className="row-between">
            <h2>Fighters ({participants.length})</h2>
            {isAdmin && (
              <button className="btn small" onClick={() => setEditSignups(!editSignups)}>
                {editSignups ? 'Done' : 'Edit sign-ups'}
              </button>
            )}
          </div>
          {editSignups ? (
            <div className="chips">
              {activePlayers.map((p) => {
                const on = !!ev.participants?.[p.id]
                return (
                  <button
                    key={p.id}
                    className={`chip ${on ? 'on' : ''}`}
                    style={on ? { borderColor: classColor(p) } : undefined}
                    onClick={() => api.setParticipant(ev.id, p.id, !on)}
                  >
                    <span className="lvl">{p.level}</span> {p.name}
                  </button>
                )
              })}
              {activePlayers.length === 0 && <p className="muted">Add players on the Roster page first.</p>}
            </div>
          ) : (
            <div className="chips">
              {participants.map((p) => (
                <span key={p.id} className="chip static">
                  <PlayerTag player={p} />
                </span>
              ))}
              {participants.length === 0 && <p className="muted">No one signed up yet.</p>}
            </div>
          )}

          {/* ---------------- Matchmaker ---------------- */}
          {isAdmin && participants.length >= 2 && ev.status !== 'done' && (
            <div className="card matchmaker">
              <h3>Matchmaker: round {nextRound}</h3>
              <div className="actions">
                <button className="btn primary" onClick={() => propose('balanced')}>
                  ⚖️ Balanced pairings
                </button>
                <button className="btn" onClick={() => propose('chaos')}>
                  🎲 Chaos pairings
                </button>
              </div>
              {proposal && (
                <>
                  <ul className="proposal">
                    {proposal.pairs.map((pr) => (
                      <li key={pr.p1 + pr.p2}>
                        <div className="vs">
                          <PlayerTag player={playerMap.get(pr.p1)} link={false} />
                          <span className="muted">vs</span>
                          <PlayerTag player={playerMap.get(pr.p2)} link={false} />
                        </div>
                        <OddsBar chance={pr.p1Chance} />
                      </li>
                    ))}
                  </ul>
                  {proposal.bye && (
                    <p className="muted">
                      Sitting out: <PlayerTag player={playerMap.get(proposal.bye)} link={false} />
                    </p>
                  )}
                  <div className="actions">
                    <button className="btn primary" onClick={confirmRound}>
                      Start round {nextRound}
                    </button>
                    <button className="btn" onClick={() => setProposal(null)}>
                      Discard
                    </button>
                  </div>
                </>
              )}
              <details>
                <summary>Add a single duel manually</summary>
                <div className="actions">
                  {(['p1', 'p2'] as const).map((k) => (
                    <select key={k} value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })}>
                      <option value="">Pick fighter…</option>
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.level} {p.name}
                        </option>
                      ))}
                    </select>
                  ))}
                  <button className="btn" onClick={addManual} disabled={!manual.p1 || !manual.p2 || manual.p1 === manual.p2}>
                    Add
                  </button>
                </div>
                {manual.p1 && manual.p2 && manual.p1 !== manual.p2 && (
                  <OddsBar
                    chance={expectedScore(rating(manual.p1), level(manual.p1), rating(manual.p2), level(manual.p2))}
                  />
                )}
              </details>
            </div>
          )}

          {/* ---------------- Duels ---------------- */}
          {[...rounds.entries()].reverse().map(([round, ms]) => (
            <div key={round}>
              <h2>Round {round}</h2>
              <ul className="duels">
                {ms.map((m) => (
                  <DuelCard key={m.id} m={m} />
                ))}
              </ul>
            </div>
          ))}
          {eventMatches.length === 0 && <p className="muted">No duels yet.</p>}
        </div>

        <aside>
          <h2>Event standings</h2>
          {eventTable.length === 0 && <p className="muted">No results yet.</p>}
          <ol className="standings">
            {eventTable.map(([pid, r], i) => (
              <li key={pid}>
                {i === 0 && ev.status === 'done' ? '🏆 ' : ''}
                <PlayerTag player={playerMap.get(pid)} showLevel={false} />{' '}
                <span className="muted">
                  {r.w}–{r.l}
                </span>{' '}
                <Delta d={r.pts} />
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </section>
  )
}

function DuelCard({ m }: { m: Match }) {
  const { playerMap, standings, isAdmin } = useData()
  const p1 = playerMap.get(m.p1)
  const p2 = playerMap.get(m.p2)
  const d = standings.deltas.get(m.id)
  const ratingOf = (pid: string) => standings.stats.get(pid)?.rating ?? RATING.start
  const chance = d?.p1Chance ?? expectedScore(ratingOf(m.p1), p1?.level ?? 1, ratingOf(m.p2), p2?.level ?? 1)
  const done = !!m.winner

  const win = (winner: string) => {
    if (!p1 || !p2) return
    const who = playerMap.get(winner)?.name
    if (confirm(`${who} wins?`)) api.recordResult(m, winner, { p1: p1.level, p2: p2.level })
  }

  const side = (pid: string, delta?: number, levelThen?: number) => {
    const isWinner = m.winner === pid
    return (
      <div className={`side ${done ? (isWinner ? 'winner' : 'loser') : ''}`}>
        <PlayerTag player={playerMap.get(pid)} level={done ? levelThen : undefined} />
        {done && delta !== undefined && <Delta d={delta} />}
        {isAdmin && !done && (
          <button className="btn small primary" onClick={() => win(pid)}>
            Won
          </button>
        )}
      </div>
    )
  }

  return (
    <li className={`card duel ${done ? 'done' : 'pending'}`}>
      <div className="vs">
        {side(m.p1, d?.p1Delta, m.p1Level)}
        <span className="muted">vs</span>
        {side(m.p2, d?.p2Delta, m.p2Level)}
      </div>
      <OddsBar chance={chance} />
      {isAdmin && (
        <div className="duel-admin">
          {done && (
            <button className="link" onClick={() => api.clearResult(m)}>
              Undo result
            </button>
          )}
          <button className="link danger" onClick={() => confirm('Remove this duel?') && api.deleteMatch(m.id)}>
            Remove
          </button>
        </div>
      )}
    </li>
  )
}
