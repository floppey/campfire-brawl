import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useData } from '../data'
import type { EventStatus } from '../types'

export const STATUS_LABEL: Record<EventStatus, string> = { upcoming: 'Upcoming', live: 'Live', done: 'Finished' }

export default function Events() {
  const { events, matches, isAdmin } = useData()
  const nav = useNavigate()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const r = await api.saveEvent({ name: name.trim(), date, status: 'upcoming' })
    setCreating(false)
    setName('')
    if (r && 'key' in r && r.key) nav(`/event/${r.key}`)
  }

  return (
    <section>
      <div className="row-between">
        <h1>Events</h1>
        {isAdmin && !creating && (
          <button className="btn primary" onClick={() => setCreating(true)}>
            + New event
          </button>
        )}
      </div>
      {creating && (
        <form className="card form" onSubmit={create}>
          <div className="form-grid">
            <label>
              Name
              <input
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Campfire Brawl #1"
              />
            </label>
            <label>
              Date
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>
          <div className="actions">
            <button className="btn primary">Create</button>
            <button type="button" className="btn" onClick={() => setCreating(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <div className="event-list">
        {events.map((e) => {
          const ms = matches.filter((m) => m.eventId === e.id)
          const done = ms.filter((m) => m.winner).length
          return (
            <Link key={e.id} to={`/event/${e.id}`} className="card event-card">
              <div>
                <div className="strong">{e.name}</div>
                <div className="muted small">{e.date}</div>
              </div>
              <div className="small muted">
                {Object.keys(e.participants ?? {}).length} fighters · {done}/{ms.length} duels
              </div>
              <span className={`status ${e.status}`}>{STATUS_LABEL[e.status]}</span>
            </Link>
          )
        })}
        {events.length === 0 && <p className="empty">No events yet.</p>}
      </div>
    </section>
  )
}
