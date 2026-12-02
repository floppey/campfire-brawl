import { describe, expect, it } from 'vitest'
import { armorySlug, armoryUrl } from '../components/PlayerTag'

describe('armory links', () => {
  it('slugs full names', () => {
    expect(armorySlug('Barry Dalive')).toBe('barry-dalive')
    expect(armorySlug('  Barry   Dalive ')).toBe('barry-dalive')
  })
  it('builds the WoW Forever armory URL', () => {
    expect(armoryUrl({ id: 'x', name: 'Barry Dalive', cls: 'Mage', level: 60, createdAt: 0 })).toBe(
      'https://worldofwarcraft.blizzard.com/en-gb/forever/eu/armory/character/barry-dalive',
    )
  })
  it('prefers a custom link', () => {
    expect(armoryUrl({ id: 'x', name: 'A B', cls: 'Mage', level: 1, createdAt: 0, armoryUrl: 'https://x.y' })).toBe(
      'https://x.y',
    )
  })
})
