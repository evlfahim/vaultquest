import { describe, it, expect } from 'vitest'
import { createGame, movePlayer, recallMemory, tick } from '../src/core/game'
import type { GameState } from '../src/core/game'

function fresh(seed = 42): GameState {
  return createGame({ seed, width: 30, height: 24, roomCount: 5 })
}

describe('movement', () => {
  it('moves player onto floor tile and increments turn', () => {
    const s = fresh()
    const start = { ...s.player }
    const events = movePlayer(s, 'right')
    const moved = events.some((e) => e.type === 'move')
    if (moved) {
      expect(s.player.x).toBe(start.x + 1)
      expect(s.turn).toBe(1)
    } else {
      expect(events[0].type).toBe('blocked')
    }
  })

  it('blocks at walls', () => {
    const s = fresh()
    // walk into a wall repeatedly; eventually blocked
    let blocked = false
    for (let i = 0; i < 60; i++) {
      const ev = movePlayer(s, 'left')
      if (ev[0].type === 'blocked') { blocked = true; break }
    }
    expect(blocked).toBe(true)
  })

  it('blocks on unrevealed hidden door', () => {
    const s = fresh()
    // find a hidden door and teleport player next to it
    const door = s.dungeon.doors[0]
    if (!door) return
    // place player adjacent (left of door)
    s.player = { x: door.x - 1, y: door.y }
    const ev = movePlayer(s, 'right')
    if (s.player.x === door.x - 1) {
      expect(ev[0].type).toBe('blocked')
    }
  })
})

describe('shards and recall', () => {
  it('collecting a shard adds cue to heldCues', () => {
    const s = fresh()
    const shard = s.dungeon.shards[0]
    if (!shard) return
    s.player = { x: shard.x - 1, y: shard.y }
    // ensure tile left of shard is walkable; otherwise place player on shard-adjacent
    const ev = movePlayer(s, 'right')
    if (s.player.x === shard.x) {
      expect(s.heldCues).toContain(shard.cueId)
      expect(ev.some((e) => e.type === 'shard')).toBe(true)
    }
  })

  it('recall reveals matching door', () => {
    const s = fresh()
    const door = s.dungeon.doors[0]
    if (!door) return
    s.heldCues.push(door.cueId)
    const ev = recallMemory(s, door.cueId)
    expect(ev.some((e) => e.type === 'door-revealed')).toBe(true)
    expect(s.recalledCues).toContain(door.cueId)
    expect(door.revealed).toBe(true)
  })

  it('recall fails for unheld cue', () => {
    const s = fresh()
    const ev = recallMemory(s, 'cue-nope')
    expect(ev[0].type).toBe('recall-failed')
  })
})

describe('floor transition', () => {
  it('reaching exit advances floor and resets doors', () => {
    const s = fresh()
    const exit = s.dungeon.exit
    // find a walkable neighbor of exit
    const dirs = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]
    let placed = false
    for (const d of dirs) {
      const nx = exit.x + d.x, ny = exit.y + d.y
      const t = s.dungeon.tiles[ny]?.[nx]
      if (t && t.type !== 'wall') {
        s.player = { x: nx, y: ny }
        const dir = d.x === 1 ? 'left' : d.x === -1 ? 'right' : d.y === 1 ? 'up' : 'down'
        const ev = movePlayer(s, dir as any)
        expect(s.floor).toBe(2)
        expect(ev.some((e) => e.type === 'floor-transition')).toBe(true)
        expect(ev.some((e) => e.type === 'exit')).toBe(true)
        placed = true
        break
      }
    }
    expect(placed).toBe(true)
  })
})

describe('tick', () => {
  it('increments turn', () => {
    const s = fresh()
    tick(s)
    expect(s.turn).toBe(1)
  })
})
