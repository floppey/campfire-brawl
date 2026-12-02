import { GIANT_SLAYER_GAP, RATING } from '../config'
import type { Match, Player } from '../types'

/** Probability that A beats B, taking both skill rating and level gap into account. */
export function expectedScore(ratingA: number, levelA: number, ratingB: number, levelB: number): number {
  const effA = ratingA + RATING.pointsPerLevel * levelA
  const effB = ratingB + RATING.pointsPerLevel * levelB
  return 1 / (1 + 10 ** ((effB - effA) / 400))
}

export function kFactor(gamesPlayed: number): number {
  return gamesPlayed < RATING.provisionalGames ? RATING.provisionalK : RATING.k
}

export interface HistoryEntry {
  matchId: string
  eventId: string
  opponent: string
  won: boolean
  before: number
  after: number
  myLevel: number
  oppLevel: number
  playedAt: number
}

export interface PlayerStats {
  rating: number
  peak: number
  wins: number
  losses: number
  /** Positive = current win streak, negative = current loss streak. */
  streak: number
  bestStreak: number
  giantSlays: number
  events: Set<string>
  history: HistoryEntry[]
}

export interface MatchDelta {
  p1Delta: number
  p2Delta: number
  /** Pre-match chance p1 wins. */
  p1Chance: number
}

export interface Standings {
  stats: Map<string, PlayerStats>
  deltas: Map<string, MatchDelta>
}

function emptyStats(): PlayerStats {
  return {
    rating: RATING.start,
    peak: RATING.start,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    giantSlays: 0,
    events: new Set(),
    history: [],
  }
}

/** Replays every finished match in order and returns ratings + per-match deltas. */
export function computeStandings(players: Player[], matches: Match[]): Standings {
  const stats = new Map<string, PlayerStats>()
  const deltas = new Map<string, MatchDelta>()
  const levelOf = new Map(players.map((p) => [p.id, p.level]))
  const get = (id: string) => {
    let s = stats.get(id)
    if (!s) stats.set(id, (s = emptyStats()))
    return s
  }
  for (const p of players) get(p.id)

  const finished = matches
    .filter((m) => m.winner && m.playedAt && (m.winner === m.p1 || m.winner === m.p2))
    .sort((a, b) => a.playedAt! - b.playedAt! || a.createdAt - b.createdAt)

  for (const m of finished) {
    const a = get(m.p1)
    const b = get(m.p2)
    const la = m.p1Level ?? levelOf.get(m.p1) ?? 1
    const lb = m.p2Level ?? levelOf.get(m.p2) ?? 1
    const ea = expectedScore(a.rating, la, b.rating, lb)
    const sa = m.winner === m.p1 ? 1 : 0
    const da = Math.round(kFactor(a.history.length) * (sa - ea))
    const db = Math.round(kFactor(b.history.length) * (1 - sa - (1 - ea)))
    deltas.set(m.id, { p1Delta: da, p2Delta: db, p1Chance: ea })

    const apply = (s: PlayerStats, d: number, won: boolean, opp: string, my: number, their: number) => {
      s.history.push({
        matchId: m.id,
        eventId: m.eventId,
        opponent: opp,
        won,
        before: s.rating,
        after: s.rating + d,
        myLevel: my,
        oppLevel: their,
        playedAt: m.playedAt!,
      })
      s.rating += d
      s.peak = Math.max(s.peak, s.rating)
      s.events.add(m.eventId)
      if (won) {
        s.wins++
        s.streak = s.streak > 0 ? s.streak + 1 : 1
        s.bestStreak = Math.max(s.bestStreak, s.streak)
        if (their - my >= GIANT_SLAYER_GAP) s.giantSlays++
      } else {
        s.losses++
        s.streak = s.streak < 0 ? s.streak - 1 : -1
      }
    }
    apply(a, da, sa === 1, m.p2, la, lb)
    apply(b, db, sa === 0, m.p1, lb, la)
  }
  return { stats, deltas }
}
