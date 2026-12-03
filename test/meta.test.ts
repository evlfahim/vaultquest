import { describe, it, expect } from 'vitest'
import {
  defaultMeta, buyItem, itemCost, itemLevel, derivedUpgrades,
  saveMeta, loadMeta, recordFloorCleared, recordRunEnd, SHOP_ITEMS,
  type StorageLike,
} from '../src/core/meta'

function memStorage(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {}
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v },
  }
}

describe('meta shop', () => {
  it('buys items and deducts gold', () => {
    const m = defaultMeta()
    m.gold = 100
    const r = buyItem(m, 'lingering-memory')
    expect(r.ok).toBe(true)
    expect(m.gold).toBe(100 - itemCost(SHOP_ITEMS[0], 0))
    expect(itemLevel(m, 'lingering-memory')).toBe(1)
  })

  it('rejects when not enough gold or maxed', () => {
    const m = defaultMeta()
    m.gold = 1
    expect(buyItem(m, 'lingering-memory').ok).toBe(false)
    m.gold = 1000
    for (let i = 0; i < 5; i++) buyItem(m, 'lingering-memory')
    expect(buyItem(m, 'lingering-memory').ok).toBe(false)
  })

  it('derives upgrades', () => {
    const m = defaultMeta()
    m.upgrades = { 'lingering-memory': 2, 'vault-charm': 1, 'deep-focus': 1 }
    const d = derivedUpgrades(m, 25)
    expect(d.decayTurns).toBe(35)
    expect(d.goldPerFloor).toBe(7)
    expect(d.maxHeldCues).toBe(4)
  })

  it('save/load round-trip', () => {
    const s = memStorage()
    const m = defaultMeta()
    m.gold = 42
    m.upgrades = { 'deep-focus': 2 }
    m.bestFloor = 7
    m.runs = 3
    saveMeta(s, m)
    const loaded = loadMeta(s)
    expect(loaded).toEqual(m)
  })

  it('loadMeta handles missing/corrupt data', () => {
    const s = memStorage()
    expect(loadMeta(s)).toEqual(defaultMeta())
    s.setItem('vaultquest-meta-v1', 'not json')
    expect(loadMeta(s)).toEqual(defaultMeta())
  })

  it('records floor clears and run ends', () => {
    const m = defaultMeta()
    recordFloorCleared(m, 3, 5)
    recordFloorCleared(m, 2, 5)
    recordRunEnd(m)
    expect(m.gold).toBe(10)
    expect(m.bestFloor).toBe(3)
    expect(m.runs).toBe(1)
  })
})
