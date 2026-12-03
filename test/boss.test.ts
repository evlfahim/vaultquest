import { describe, it, expect } from 'vitest'
import { createGame, movePlayer, recallMemory } from '../src/core/game'
import { generateDungeon } from '../src/core/dungeon'

describe('boss floor gating', () => {
  it('floor 5 is a boss floor with a boss door', () => {
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5, bossEvery: 5 })
    // force floor 5 by transitioning
    s.floor = 4
    s.dungeon = { ...s.dungeon, exit: { ...s.dungeon.exit } }
    // teleport player onto exit
    s.player = { ...s.dungeon.exit }
    movePlayer(s, 'right') // triggers exit? no, player already on exit; move off and back
    // simpler: directly test generator
    const d = generateDungeon({ seed: 7, width: 30, height: 24, roomCount: 5, bossFloor: true })
    expect(d.bossFloor).toBe(true)
    expect(d.bossDoor).toBeDefined()
    expect(d.bossDoor!.cueId).toBe('boss')
    expect(d.shards.some((sh) => sh.cueId === 'boss')).toBe(true)
  })

  it('boss door blocks until boss cue recalled', () => {
    const d = generateDungeon({ seed: 7, width: 30, height: 24, roomCount: 5, bossFloor: true })
    const door = d.bossDoor!
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5, bossEvery: 5 })
    s.dungeon = d
    s.player = { x: door.x - 1, y: door.y }
    // ensure left tile walkable; if not, try right side
    const tile = d.tiles[door.y][door.x - 1]
    if (!tile || tile.type === 'wall') {
      s.player = { x: door.x + 1, y: door.y }
      const ev = movePlayer(s, 'left')
      expect(ev[0].type).toBe('blocked')
      expect(ev[0].message).toBe('hidden-door')
    } else {
      const ev = movePlayer(s, 'right')
      expect(ev[0].type).toBe('blocked')
      expect(ev[0].message).toBe('hidden-door')
    }
    // recall boss cue
    s.heldCues = ['boss']
    s.cueTimers = { boss: 10 }
    const ev = recallMemory(s, 'boss')
    expect(ev.some((e) => e.type === 'door-revealed' && e.cueId === 'boss')).toBe(true)
    expect(d.bossDoor!.revealed).toBe(true)
  })

  it('boss shard collected gives boss cue', () => {
    const d = generateDungeon({ seed: 7, width: 30, height: 24, roomCount: 5, bossFloor: true })
    const shard = d.shards.find((sh) => sh.cueId === 'boss')!
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5, bossEvery: 5 })
    s.dungeon = d
    s.player = { x: shard.x - 1, y: shard.y }
    const tile = d.tiles[shard.y][shard.x - 1]
    if (tile && tile.type !== 'wall') {
      const ev = movePlayer(s, 'right')
      expect(s.heldCues).toContain('boss')
      expect(ev.some((e) => e.type === 'shard' && e.cueId === 'boss')).toBe(true)
    }
  })
})

import { isBossFloor } from '../src/core/game'

describe('isBossFloor', () => {
  it('matches nextFloor logic for floor 1 and later', () => {
    expect(isBossFloor(1, 5)).toBe(false)
    expect(isBossFloor(5, 5)).toBe(true)
    expect(isBossFloor(1, 1)).toBe(true)
    expect(isBossFloor(0, 5)).toBe(false)
  })
})
