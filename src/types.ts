import type { WowClass } from './config'

export interface Player {
  id: string
  name: string
  cls: WowClass
  race?: string
  level: number
  /** Optional explicit armory / profile link; overrides ARMORY_URL_TEMPLATE. */
  armoryUrl?: string
  note?: string
  retired?: boolean
  createdAt: number
}

export type EventStatus = 'upcoming' | 'live' | 'done'

export interface BrawlEvent {
  id: string
  name: string
  date: string // yyyy-mm-dd
  status: EventStatus
  notes?: string
  /** playerId -> true */
  participants?: Record<string, true>
  createdAt: number
}

export interface Match {
  id: string
  eventId: string
  round: number
  p1: string
  p2: string
  /** Levels at the moment the result was recorded. */
  p1Level?: number
  p2Level?: number
  winner?: string | null
  /** Set when the result is recorded; drives Elo replay order. */
  playedAt?: number | null
  createdAt: number
}
