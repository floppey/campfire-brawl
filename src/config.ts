// ---------------------------------------------------------------------------
// Tournament tuning. Change these freely – ratings are recomputed from the
// full match history every time, so tweaks apply retroactively.
// ---------------------------------------------------------------------------

export const RATING = {
  /** Rating every new player starts at. */
  start: 1000,
  /** Normal K-factor (max points moved per duel). */
  k: 32,
  /** Higher K for a player's first few duels so they find their level fast. */
  provisionalK: 48,
  provisionalGames: 5,
  /**
   * How many Elo points one character level is "worth" when predicting a duel.
   * 40/level => a 10-level gap gives the higher level ~91% expected win chance,
   * so they gain almost nothing for winning and lose a lot for losing.
   * Rating therefore measures *skill relative to level*, not raw power.
   */
  pointsPerLevel: 40,
}

export const MAX_LEVEL = 60

/** "Giant Slayer" badge: beat someone at least this many levels above you. */
export const GIANT_SLAYER_GAP = 5

/**
 * Armory link. WoW Forever is realmless, so characters are identified by their
 * full name (first + surname). `{name}` becomes a slug: "Barry Dalive" ->
 * "barry-dalive". A per-player armory link, if set, overrides this.
 */
export const ARMORY_URL_TEMPLATE: string = 'https://worldofwarcraft.blizzard.com/en-gb/forever/eu/armory/character/{name}'

export const CLASSES = {
  Warrior: '#C69B6D',
  Hunter: '#AAD372',
  Rogue: '#FFF468',
  Priest: '#FFFFFF',
  Shaman: '#0070DD',
  Mage: '#3FC7EB',
  Warlock: '#8788EE',
  Druid: '#FF7C0A',
  Paladin: '#F48CBA',
} as const

export type WowClass = keyof typeof CLASSES

export const RACES = ['Orc', 'Undead', 'Tauren', 'Troll', 'Blood Elf', 'Goblin', 'Other'] as const
