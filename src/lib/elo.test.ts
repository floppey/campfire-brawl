import { describe, expect, it } from 'vitest'
import { computeStandings, expectedScore } from './elo'
import { balancedPairings } from './matchmaking'
import type { Match, Player } from '../types'

const player = (id: string, level: number): Player => ({ id, name: id, cls: 'Warrior', level, createdAt: 0 })
const match = (id: string, p1: string, p2: string, winner: string, t: number, l1?: number, l2?: number): Match => ({
  id,
  eventId: 'e1',
  round: 1,
  p1,
  p2,
  winner,
  playedAt: t,
  createdAt: t,
  p1Level: l1,
  p2Level: l2,
})

describe('expectedScore', () => {
  it('is 50% for equal rating and level', () => {
    expect(expectedScore(1000, 60, 1000, 60)).toBeCloseTo(0.5)
  })
  it('heavily favours the higher level', () => {
    expect(expectedScore(1000, 60, 1000, 30)).toBeGreaterThan(0.99)
  })
})

describe('computeStandings', () => {
  it('gives a 60 almost nothing for stomping a 30, and the 30 loses almost nothing', () => {
    const { stats } = computeStandings([player('a', 60), player('b', 30)], [match('m', 'a', 'b', 'a', 1, 60, 30)])
    expect(stats.get('a')!.rating - 1000).toBeLessThanOrEqual(1)
    expect(1000 - stats.get('b')!.rating).toBeLessThanOrEqual(1)
  })

  it('rewards an upset heavily and counts a giant slay', () => {
    const { stats } = computeStandings([player('a', 60), player('b', 50)], [match('m', 'a', 'b', 'b', 1, 60, 50)])
    expect(stats.get('b')!.rating).toBeGreaterThan(1040)
    expect(stats.get('b')!.giantSlays).toBe(1)
  })

  it('replays in playedAt order and tracks streaks', () => {
    const ps = [player('a', 40), player('b', 40)]
    const ms = [match('2', 'a', 'b', 'a', 2), match('1', 'a', 'b', 'a', 1), match('3', 'a', 'b', 'b', 3)]
    const { stats } = computeStandings(ps, ms)
    expect(stats.get('a')!.history.map((h) => h.matchId)).toEqual(['1', '2', '3'])
    expect(stats.get('a')!.bestStreak).toBe(2)
    expect(stats.get('a')!.streak).toBe(-1)
    expect(stats.get('a')!.rating + stats.get('b')!.rating).toBe(2000)
  })

  it('uses the levels frozen at duel time, not current levels', () => {
    // b was 50 when they beat a (60), but has since dinged 60.
    const then = computeStandings([player('a', 60), player('b', 60)], [match('m', 'a', 'b', 'b', 1, 60, 50)])
    expect(then.stats.get('b')!.giantSlays).toBe(1)
    expect(then.stats.get('b')!.rating).toBeGreaterThan(1040)
    expect(then.stats.get('b')!.history[0].myLevel).toBe(50)
  })

  it('ignores undone results that still carry a timestamp', () => {
    const m: Match = { ...match('m', 'a', 'b', 'a', 1, 30, 30), winner: null }
    const { stats } = computeStandings([player('a', 30), player('b', 30)], [m])
    expect(stats.get('a')!.history).toHaveLength(0)
  })

  it('ignores unfinished matches', () => {
    const m: Match = { id: 'x', eventId: 'e', round: 1, p1: 'a', p2: 'b', createdAt: 0 }
    const { stats } = computeStandings([player('a', 10), player('b', 10)], [m])
    expect(stats.get('a')!.rating).toBe(1000)
  })
})

describe('balancedPairings', () => {
  it('pairs similar levels together', () => {
    const ps = [player('a', 60), player('b', 59), player('c', 25), player('d', 24)]
    const map = new Map(ps.map((p) => [p.id, p]))
    const { pairs, bye } = balancedPairings(['a', 'c', 'b', 'd'], map, new Map(), [], [])
    expect(bye).toBeUndefined()
    expect(pairs.map((p) => [p.p1, p.p2].sort().join()).sort()).toEqual(['a,b', 'c,d'])
  })

  it('gives the bye to whoever has duelled most this event', () => {
    const ps = [player('a', 60), player('b', 60), player('c', 60)]
    const map = new Map(ps.map((p) => [p.id, p]))
    const prior = [match('m', 'a', 'b', 'a', 1)]
    const { pairs, bye } = balancedPairings(['a', 'b', 'c'], map, new Map(), prior, prior)
    expect(['a', 'b']).toContain(bye)
    expect(pairs).toHaveLength(1)
  })

  it('avoids rematches within the same event', () => {
    const ps = [player('a', 60), player('b', 60), player('c', 59), player('d', 59)]
    const map = new Map(ps.map((p) => [p.id, p]))
    const prior = [match('m', 'a', 'b', 'a', 1)]
    const { pairs } = balancedPairings(['a', 'b', 'c', 'd'], map, new Map(), prior, prior)
    expect(pairs.some((p) => [p.p1, p.p2].sort().join() === 'a,b')).toBe(false)
  })
})
