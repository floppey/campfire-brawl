import { useState } from 'react'
import { CLASSES, MAX_LEVEL, RACES, type WowClass } from '../config'
import { PlayerTag } from '../components/PlayerTag'
import { api, useData } from '../data'
import type { Player } from '../types'

type Draft = Omit<Player, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
const blank: Draft = { name: '', cls: 'Warrior', level: 1, race: '', armoryUrl: '', note: '' }

export function PlayerForm({ initial, onDone }: { initial?: Player; onDone: () => void }) {
  const [d, setD] = useState<Draft>(initial ? { ...blank, ...initial } : blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD({ ...d, [k]: v })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await api.savePlayer({ ...d, name: d.name.trim(), level: Math.min(MAX_LEVEL, Math.max(1, d.level)) })
      onDone()
    } catch (x) {
      setErr(String(x))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Name
          <input required value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="Full name, e.g. Barry Dalive" />
        </label>
        <label>
          Level
          <input
            type="number"
            min={1}
            max={MAX_LEVEL}
            required
            value={d.level}
            onChange={(e) => set('level', Number(e.target.value))}
          />
        </label>
        <label>
          Class
          <select value={d.cls} onChange={(e) => set('cls', e.target.value as WowClass)}>
            {Object.keys(CLASSES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Race
          <select value={d.race} onChange={(e) => set('race', e.target.value)}>
            <option value="">–</option>
            {RACES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="wide">
          Custom armory link <span className="muted">(optional, only if the automatic one is wrong)</span>
          <input value={d.armoryUrl} onChange={(e) => set('armoryUrl', e.target.value)} placeholder="https://…" />
        </label>
        <label className="wide">
          Note <span className="muted">(optional, e.g. "Mostly plays alt")</span>
          <input value={d.note} onChange={(e) => set('note', e.target.value)} />
        </label>
        {initial && (
          <label className="check wide">
            <input type="checkbox" checked={!!d.retired} onChange={(e) => set('retired', e.target.checked)} />
            Retired (hide from leaderboard and sign-ups, keep history)
          </label>
        )}
      </div>
      {err && <p className="error">{err}</p>}
      <div className="actions">
        <button className="btn primary" disabled={busy}>
          {initial ? 'Save' : 'Add player'}
        </button>
        <button type="button" className="btn" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function Players() {
  const { players, standings, isAdmin } = useData()
  const [adding, setAdding] = useState(false)
  const [q, setQ] = useState('')
  const list = players
    .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!!a.retired) - Number(!!b.retired) || b.level - a.level || a.name.localeCompare(b.name))

  return (
    <section>
      <div className="row-between">
        <h1>Roster</h1>
        {isAdmin && !adding && (
          <button className="btn primary" onClick={() => setAdding(true)}>
            + Add player
          </button>
        )}
      </div>
      {adding && <PlayerForm onDone={() => setAdding(false)} />}
      <input className="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="roster">
        {list.map((p) => {
          const s = standings.stats.get(p.id)
          return (
            <div key={p.id} className={`card roster-card ${p.retired ? 'retired' : ''}`}>
              <PlayerTag player={p} />
              <div className="muted small">
                {p.race ? `${p.race} ` : ''}
                {p.cls}
              </div>
              <div className="small">
                {s?.rating} · {s?.wins}–{s?.losses}
              </div>
            </div>
          )
        })}
        {list.length === 0 && <p className="empty">No players yet.</p>}
      </div>
    </section>
  )
}
