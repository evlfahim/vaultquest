import { describe, it, expect } from 'vitest'
import { createGame, movePlayer, recallMemory, tick } from '../src/core/game'
import type { GameState } from '../src/core/game'

function fresh(seed = 42, decayTurns = 5): GameState {
  return createGame({ seed, width: 30, height: 24, roomCount: 5, decayTurns })
}

describe('memory collection', () => {
  it('collecting a shard sets a decay timer and increments stats', () => {
    const s = fresh()
    const shard = s.dungeon.shards[0]
    if (!shard) return
    s.player = { x: shard.x - 1, y: shard.y }
    const ev = movePlayer(s, 'right')
    if (s.player.x === shard.x) {
      expect(s.heldCues).toContain(shard.cueId)
      expect(s.cueTimers[shard.cueId]).toBe(4)
      expect(s.stats.collected).toBe(1)
      expect(ev.some((e) => e.type === 'shard')).toBe(true)
    }
  })
})

describe('decay', () => {
  it('cue fades after decayTurns and emits cue-lost', () => {
    const s = fresh(42, 3)
    s.heldCues.push('cue-x')
    s.cueTimers['cue-x'] = 3
    tick(s); tick(s)
    expect(s.heldCues).toContain('cue-x')
    const ev = tick(s)
    expect(s.heldCues).not.toContain('cue-x')
    expect(s.stats.lost).toBe(1)
    expect(ev.some((e) => e.type === 'cue-lost' && e.cueId === 'cue-x')).toBe(true)
  })

  it('emits cue-decay with remaining turns each tick', () => {
    const s = fresh(42, 5)
    s.heldCues.push('cue-y')
    s.cueTimers['cue-y'] = 5
    const ev = tick(s)
    expect(ev.some((e) => e.type === 'cue-decay' && e.cueId === 'cue-y' && e.turnsLeft === 4)).toBe(true)
  })

  it('movement also decays cues', () => {
    const s = fresh(42, 2)
    s.heldCues.push('cue-z')
    s.cueTimers['cue-z'] = 2
    // force a blocked move (turn passes, decay happens)
    const start = { ...s.player }
    // walk into wall: try all directions until blocked
    let decayed = false
    for (let i = 0; i < 4; i++) {
      const ev = movePlayer(s, ['up','down','left','right'][i] as any)
      if (ev.some((e) => e.type === 'cue-decay' || e.type === 'cue-lost')) { decayed = true; break }
    }
    expect(decayed).toBe(true)
    expect(s.turn).toBeGreaterThan(0)
  })
})

describe('recall and reveal', () => {
  it('recall reveals matching door and increments stats', () => {
    const s = fresh()
    const door = s.dungeon.doors[0]
    if (!door) return
    s.heldCues.push(door.cueId)
    s.cueTimers[door.cueId] = 10
    const ev = recallMemory(s, door.cueId)
    expect(ev.some((e) => e.type === 'door-revealed')).toBe(true)
    expect(s.stats.recalled).toBe(1)
    expect(door.revealed).toBe(true)
  })

  it('recall of already-recalled cue fails', () => {
    const s = fresh()
    const door = s.dungeon.doors[0]
    if (!door) return
    s.heldCues.push(door.cueId)
    s.cueTimers[door.cueId] = 10
    recallMemory(s, door.cueId)
    const ev = recallMemory(s, door.cueId)
    expect(ev[0].type).toBe('recall-failed')
  })

  it('revealed door becomes walkable', () => {
    const s = fresh()
    const door = s.dungeon.doors[0]
    if (!door) return
    s.heldCues.push(door.cueId)
    s.cueTimers[door.cueId] = 10
    recallMemory(s, door.cueId)
    // place player left of door
    s.player = { x: door.x - 1, y: door.y }
    const ev = movePlayer(s, 'right')
    expect(ev.some((e) => e.type === 'move')).toBe(true)
  })
})

describe('memory-full pickup', () => {
  it('does not consume the shard and emits a clear memory-full message', () => {
    const s = fresh(42)
    s.maxHeldCues = 1
    s.heldCues.push('cue-other')
    s.cueTimers['cue-other'] = 10
    const shard = s.dungeon.shards[0]
    if (!shard) return
    s.player = { x: shard.x - 1, y: shard.y }
    const ev = movePlayer(s, 'right')
    if (s.player.x === shard.x) {
      expect(shard.collected).toBe(false)
      expect(s.heldCues).toEqual(['cue-other'])
      expect(s.stats.collected).toBe(0)
      expect(ev.some((e) => e.type === 'blocked' && e.message === 'memory full')).toBe(true)
      expect(ev.some((e) => e.type === 'shard')).toBe(false)
    }
  })
})
