import { describe, it, expect } from 'vitest'
import { generateDungeon } from '../src/core/dungeon'
import type { Dungeon } from '../src/core/types'

function isWalkable(d: Dungeon, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= d.width || y >= d.height) return false
  const t = d.tiles[y][x].type
  return t === 'floor' || t === 'hiddenDoor'
}

function reachable(d: Dungeon): Set<string> {
  const seen = new Set<string>()
  const q = [{ x: d.spawn.x, y: d.spawn.y }]
  seen.add(`${d.spawn.x},${d.spawn.y}`)
  while (q.length) {
    const p = q.shift()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = p.x + dx
      const ny = p.y + dy
      const k = `${nx},${ny}`
      if (seen.has(k)) continue
      if (!isWalkable(d, nx, ny)) continue
      seen.add(k)
      q.push({ x: nx, y: ny })
    }
  }
  return seen
}

describe('generateDungeon', () => {
  it('produces a connected dungeon (exit reachable from spawn)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const d = generateDungeon({ seed })
      const seen = reachable(d)
      expect(seen.has(`${d.exit.x},${d.exit.y}`)).toBe(true)
    }
  })

  it('places hidden doors on corridor tiles and keeps them walkable', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const d = generateDungeon({ seed })
      expect(d.doors.length).toBeGreaterThan(0)
      for (const door of d.doors) {
        expect(d.tiles[door.y][door.x].type).toBe('hiddenDoor')
        expect(d.tiles[door.y][door.x].cueId).toBe(door.cueId)
      }
    }
  })

  it('places one shard per door cue', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const d = generateDungeon({ seed })
      expect(d.shards.length).toBe(d.doors.length)
      const cueIds = new Set(d.doors.map((door) => door.cueId))
      for (const shard of d.shards) {
        expect(cueIds.has(shard.cueId)).toBe(true)
        expect(d.tiles[shard.y][shard.x].type).toBe('floor')
      }
    }
  })

  it('is deterministic for a given seed', () => {
    const a = generateDungeon({ seed: 42 })
    const b = generateDungeon({ seed: 42 })
    expect(a.rooms).toEqual(b.rooms)
    expect(a.doors).toEqual(b.doors)
    expect(a.shards).toEqual(b.shards)
  })
})
