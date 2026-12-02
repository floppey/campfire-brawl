import { RATING } from '../config'
import type { Match, Player } from '../types'
import { expectedScore } from './elo'

export interface Pairing {
  p1: string
  p2: string
  /** Chance p1 wins (0..1). 0.5 = perfectly balanced. */
  p1Chance: number
}

export interface PairingResult {
  pairs: Pairing[]
  bye?: string
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/**
 * Builds balanced duels: pairs players whose level-adjusted strength is
 * closest, avoiding rematches inside the same event. Greedy – picks the most
 * balanced remaining pair each step, which is plenty for guild-sized groups.
 */
export function balancedPairings(
  playerIds: string[],
  players: Map<string, Player>,
  ratings: Map<string, number>,
  eventMatches: Match[],
  allMatches: Match[],
): PairingResult {
  const ids = [...playerIds]
  let bye: string | undefined

  const playedInEvent = new Map<string, number>()
  const metInEvent = new Map<string, number>()
  for (const m of eventMatches) {
    playedInEvent.set(m.p1, (playedInEvent.get(m.p1) ?? 0) + 1)
    playedInEvent.set(m.p2, (playedInEvent.get(m.p2) ?? 0) + 1)
    const k = pairKey(m.p1, m.p2)
    metInEvent.set(k, (metInEvent.get(k) ?? 0) + 1)
  }
  const metEver = new Map<string, number>()
  for (const m of allMatches) {
    const k = pairKey(m.p1, m.p2)
    metEver.set(k, (metEver.get(k) ?? 0) + 1)
  }

  // Odd count: whoever has duelled most this event sits out (random tiebreak).
  if (ids.length % 2 === 1) {
    shuffle(ids)
    ids.sort((a, b) => (playedInEvent.get(b) ?? 0) - (playedInEvent.get(a) ?? 0))
    bye = ids.shift()
  }

  const rating = (id: string) => ratings.get(id) ?? RATING.start
  const level = (id: string) => players.get(id)?.level ?? 1
  const chance = (a: string, b: string) => expectedScore(rating(a), level(a), rating(b), level(b))

  const costs = new Map<string, number>()
  const candidates: { a: string; b: string; cost: number }[] = []
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i]
      const b = ids[j]
      const k = pairKey(a, b)
      const imbalance = Math.abs(chance(a, b) - 0.5) // 0 = coin flip, 0.5 = stomp
      const cost =
        imbalance +
        (metInEvent.get(k) ?? 0) * 1 + // strongly avoid rematch tonight
        (metEver.get(k) ?? 0) * 0.03 + // mildly prefer fresh opponents
        Math.random() * 0.01 // jitter so re-rolls differ
      costs.set(k, cost)
      candidates.push({ a, b, cost })
    }
  }
  candidates.sort((x, y) => x.cost - y.cost)
  const cost = (a: string, b: string) => costs.get(pairKey(a, b))!

  // 1) Greedy: take the cheapest available pair each step.
  const used = new Set<string>()
  const raw: [string, string][] = []
  for (const c of candidates) {
    if (used.has(c.a) || used.has(c.b)) continue
    used.add(c.a)
    used.add(c.b)
    raw.push([c.a, c.b])
  }

  // 2) Improve: swap partners between two pairs whenever that lowers total cost.
  for (let improved = true, guard = 0; improved && guard < 100; guard++) {
    improved = false
    for (let i = 0; i < raw.length; i++) {
      for (let j = i + 1; j < raw.length; j++) {
        const [a, b] = raw[i]
        const [c, d] = raw[j]
        const now = cost(a, b) + cost(c, d)
        const alt1 = cost(a, c) + cost(b, d)
        const alt2 = cost(a, d) + cost(b, c)
        if (alt1 < now - 1e-9 && alt1 <= alt2) {
          raw[i] = [a, c]
          raw[j] = [b, d]
          improved = true
        } else if (alt2 < now - 1e-9) {
          raw[i] = [a, d]
          raw[j] = [b, c]
          improved = true
        }
      }
    }
  }

  const pairs = raw.map(([a, b]) => ({ p1: a, p2: b, p1Chance: chance(a, b) }))
  return { pairs, bye }
}

/** Pure chaos. */
export function randomPairings(
  playerIds: string[],
  players: Map<string, Player>,
  ratings: Map<string, number>,
): PairingResult {
  const ids = shuffle([...playerIds])
  const bye = ids.length % 2 === 1 ? ids.pop() : undefined
  const rating = (id: string) => ratings.get(id) ?? RATING.start
  const level = (id: string) => players.get(id)?.level ?? 1
  const pairs: Pairing[] = []
  for (let i = 0; i < ids.length; i += 2) {
    const [a, b] = [ids[i], ids[i + 1]]
    pairs.push({ p1: a, p2: b, p1Chance: expectedScore(rating(a), level(a), rating(b), level(b)) })
  }
  return { pairs, bye }
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
