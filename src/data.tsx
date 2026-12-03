import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { onValue, push, ref, remove, set, update } from 'firebase/database'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { auth, db, googleProvider } from './firebase'
import { computeStandings, type Standings } from './lib/elo'
import type { BrawlEvent, Match, Player } from './types'

interface Data {
  loading: boolean
  players: Player[]
  playerMap: Map<string, Player>
  events: BrawlEvent[]
  matches: Match[]
  standings: Standings
  user: User | null
  isAdmin: boolean
}

const Ctx = createContext<Data | null>(null)

function toList<T>(val: Record<string, Omit<T, 'id'>> | null): T[] {
  return val ? Object.entries(val).map(([id, v]) => ({ ...v, id }) as T) : []
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [players, setPlayers] = useState<Player[] | null>(null)
  const [events, setEvents] = useState<BrawlEvent[] | null>(null)
  const [matches, setMatches] = useState<Match[] | null>(null)
  const [user, setUser] = useState<User | null>(null)
  /** uid whose admin flag was confirmed by the database (null = not admin). */
  const [adminUid, setAdminUid] = useState<string | null>(null)
  const isAdmin = !!user && adminUid === user.uid

  useEffect(() => {
    if (!db) return
    const offs = [
      onValue(ref(db, 'players'), (s) => setPlayers(toList<Player>(s.val()))),
      onValue(ref(db, 'events'), (s) => setEvents(toList<BrawlEvent>(s.val()))),
      onValue(ref(db, 'matches'), (s) => setMatches(toList<Match>(s.val()))),
    ]
    return () => offs.forEach((off) => off())
  }, [])

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  useEffect(() => {
    if (!db || !user) return
    const uid = user.uid
    return onValue(
      ref(db, `admins/${uid}`),
      (s) => setAdminUid(s.val() === true ? uid : null),
      () => setAdminUid(null),
    )
  }, [user])

  const value = useMemo<Data>(() => {
    const ps = players ?? []
    const ms = matches ?? []
    return {
      loading: !!db && (players === null || events === null || matches === null),
      players: ps,
      playerMap: new Map(ps.map((p) => [p.id, p])),
      events: [...(events ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
      matches: ms,
      standings: computeStandings(ps, ms),
      user,
      isAdmin,
    }
  }, [players, events, matches, user, isAdmin])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): Data {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData outside DataProvider')
  return v
}

// --- writes (only succeed for admins, enforced by database rules) -----------

const strip = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T

export const api = {
  signIn: () =>
    signInWithPopup(auth, googleProvider).catch((e: { code?: string; message?: string }) => {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return
      alert(
        e.code === 'auth/popup-blocked'
          ? 'Your browser blocked the sign-in popup. Allow popups for this site and try again.'
          : `Sign-in failed: ${e.message ?? e}`,
      )
    }),
  signOut: () => signOut(auth),

  savePlayer(p: Omit<Player, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) {
    const { id, ...rest } = p
    const data = strip({ ...rest, createdAt: rest.createdAt ?? Date.now() })
    return id ? set(ref(db!, `players/${id}`), data) : push(ref(db!, 'players'), data)
  },
  deletePlayer: (id: string) => remove(ref(db!, `players/${id}`)),

  saveEvent(e: Omit<BrawlEvent, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) {
    const { id, ...rest } = e
    const data = strip({ ...rest, createdAt: rest.createdAt ?? Date.now() })
    return id ? set(ref(db!, `events/${id}`), data) : push(ref(db!, 'events'), data)
  },
  updateEvent: (id: string, patch: Partial<BrawlEvent>) => update(ref(db!, `events/${id}`), patch),
  setParticipant: (eventId: string, playerId: string, on: boolean) =>
    set(ref(db!, `events/${eventId}/participants/${playerId}`), on ? true : null),
  async deleteEvent(id: string, matches: Match[]) {
    const patch: Record<string, null> = { [`events/${id}`]: null }
    for (const m of matches) if (m.eventId === id) patch[`matches/${m.id}`] = null
    return update(ref(db!), patch)
  },

  addMatches(eventId: string, round: number, pairs: { p1: string; p2: string }[]) {
    const patch: Record<string, Omit<Match, 'id'>> = {}
    const now = Date.now()
    pairs.forEach(({ p1, p2 }, i) => {
      const key = push(ref(db!, 'matches')).key!
      patch[`matches/${key}`] = { eventId, round, p1, p2, createdAt: now + i }
    })
    return update(ref(db!), patch)
  },
  /**
   * Records the winner and freezes both players' levels as they are right now.
   * If the result was undone and is being re-entered, the original levels and
   * timestamp are kept so the duel stays where it was in rating history.
   */
  recordResult: (m: Match, winner: string, levels: { p1: number; p2: number }) =>
    update(ref(db!, `matches/${m.id}`), {
      winner,
      playedAt: m.playedAt ?? Date.now(),
      p1Level: m.p1Level ?? levels.p1,
      p2Level: m.p2Level ?? levels.p2,
    }),
  /** Clears only the winner; frozen levels and timestamp stay for re-entry. */
  clearResult: (m: Match) => update(ref(db!, `matches/${m.id}`), { winner: null }),
  deleteMatch: (id: string) => remove(ref(db!, `matches/${id}`)),
}
