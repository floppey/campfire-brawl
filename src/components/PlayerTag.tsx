import { Link } from 'react-router-dom'
import { ARMORY_URL_TEMPLATE, CLASSES } from '../config'
import type { Player } from '../types'

/** "Barry Dalive" -> "barry-dalive" */
export function armorySlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('-')
}

export function armoryUrl(p: Player): string | undefined {
  if (p.armoryUrl) return p.armoryUrl
  if (ARMORY_URL_TEMPLATE && p.name.trim()) return ARMORY_URL_TEMPLATE.replace('{name}', armorySlug(p.name))
  return undefined
}

export function classColor(p?: Player): string {
  return (p && CLASSES[p.cls]) ?? '#ccc'
}

export function PlayerTag({
  player,
  showLevel = true,
  link = true,
  level,
}: {
  player?: Player
  showLevel?: boolean
  link?: boolean
  /** Level to display instead of the current one (e.g. level at the time of a duel). */
  level?: number
}) {
  if (!player) return <span className="muted">Unknown</span>
  const name = (
    <span className="pname" style={{ color: classColor(player) }}>
      {player.name}
    </span>
  )
  return (
    <span className="ptag">
      {showLevel && (
        <span className="lvl" title={level !== undefined && level !== player.level ? `Now level ${player.level}` : undefined}>
          {level ?? player.level}
        </span>
      )}
      {link ? <Link to={`/player/${player.id}`}>{name}</Link> : name}
    </span>
  )
}

export function ArmoryLink({ player }: { player: Player }) {
  const url = armoryUrl(player)
  if (!url) return null
  return (
    <a className="armory" href={url} target="_blank" rel="noreferrer" title="Open armory profile">
      Armory ↗
    </a>
  )
}
