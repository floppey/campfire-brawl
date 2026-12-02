import { RATING } from '../config'
import type { PlayerStats } from './elo'

export interface Badge {
  icon: string
  label: string
  title: string
}

export function badgesFor(s: PlayerStats | undefined, isTop: boolean): Badge[] {
  if (!s) return []
  const out: Badge[] = []
  const games = s.wins + s.losses
  if (isTop && games > 0) out.push({ icon: '👑', label: 'Champion', title: 'Highest rating in the guild' })
  if (s.streak >= 3) out.push({ icon: '🔥', label: 'On fire', title: `${s.streak} wins in a row` })
  if (s.giantSlays > 0)
    out.push({ icon: '🗡️', label: 'Giant slayer', title: `Beat a much higher level ${s.giantSlays}×` })
  if (s.events.size >= 3) out.push({ icon: '🏕️', label: 'Regular', title: `Fought at ${s.events.size} events` })
  if (s.streak <= -3) out.push({ icon: '🪦', label: 'Rough night', title: `${-s.streak} losses in a row` })
  if (games > 0 && games < RATING.provisionalGames)
    out.push({ icon: '🐣', label: 'Fresh', title: 'Provisional rating – still settling in' })
  return out
}
