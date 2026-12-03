/** Meta progression: gold, shop upgrades, persistence (framework-free). */

export interface ShopItem {
  id: string
  name: string
  description: string
  baseCost: number
  maxLevel: number
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'lingering-memory',
    name: 'Lingering Memory',
    description: '+5 turns of cue decay per level',
    baseCost: 20,
    maxLevel: 5,
  },
  {
    id: 'vault-charm',
    name: 'Vault Charm',
    description: '+2 gold per floor cleared per level',
    baseCost: 25,
    maxLevel: 5,
  },
  {
    id: 'deep-focus',
    name: 'Deep Focus',
    description: '+1 max held memories per level',
    baseCost: 30,
    maxLevel: 3,
  },
]

export interface MetaState {
  gold: number
  upgrades: Record<string, number>
  bestFloor: number
  runs: number
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const META_STORAGE_KEY = 'vaultquest-meta-v1'

export function defaultMeta(): MetaState {
  return { gold: 0, upgrades: {}, bestFloor: 0, runs: 0 }
}

export function itemLevel(meta: MetaState, id: string): number {
  return meta.upgrades[id] ?? 0
}

export function itemCost(item: ShopItem, level: number): number {
  return item.baseCost * (level + 1)
}

export function buyItem(meta: MetaState, id: string): { ok: boolean; reason?: string } {
  const item = SHOP_ITEMS.find((i) => i.id === id)
  if (!item) return { ok: false, reason: 'unknown-item' }
  const level = itemLevel(meta, id)
  if (level >= item.maxLevel) return { ok: false, reason: 'max-level' }
  const cost = itemCost(item, level)
  if (meta.gold < cost) return { ok: false, reason: 'not-enough-gold' }
  meta.gold -= cost
  meta.upgrades[id] = level + 1
  return { ok: true }
}

export interface DerivedUpgrades {
  decayTurns: number
  goldPerFloor: number
  maxHeldCues: number
}

export function derivedUpgrades(meta: MetaState, baseDecayTurns: number): DerivedUpgrades {
  return {
    decayTurns: baseDecayTurns + itemLevel(meta, 'lingering-memory') * 5,
    goldPerFloor: 5 + itemLevel(meta, 'vault-charm') * 2,
    maxHeldCues: 3 + itemLevel(meta, 'deep-focus'),
  }
}

export function recordFloorCleared(meta: MetaState, floor: number, goldPerFloor: number): void {
  meta.gold += goldPerFloor
  if (floor > meta.bestFloor) meta.bestFloor = floor
}

export function recordRunEnd(meta: MetaState): void {
  meta.runs++
}

export function saveMeta(storage: StorageLike, meta: MetaState): void {
  storage.setItem(META_STORAGE_KEY, JSON.stringify(meta))
}

export function loadMeta(storage: StorageLike): MetaState {
  try {
    const raw = storage.getItem(META_STORAGE_KEY)
    if (!raw) return defaultMeta()
    const parsed = JSON.parse(raw) as Partial<MetaState>
    return {
      gold: typeof parsed.gold === 'number' ? parsed.gold : 0,
      upgrades: parsed.upgrades && typeof parsed.upgrades === 'object' ? { ...parsed.upgrades } : {},
      bestFloor: typeof parsed.bestFloor === 'number' ? parsed.bestFloor : 0,
      runs: typeof parsed.runs === 'number' ? parsed.runs : 0,
    }
  } catch {
    return defaultMeta()
  }
}
