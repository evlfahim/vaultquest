import { describe, it, expect } from 'vitest'
import { createGame, movePlayer, recallMemory, tick, type GameState, type Direction } from '../src/core/game'
import type { Vec } from '../src/core/types'

const DIRS: Record<string, Vec> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }

function walkable(state: GameState, x: number, y: number): boolean {
  const d = state.dungeon
  if (x < 0 || y < 0 || x >= d.width || y >= d.height) return false
  const t = d.tiles[y][x]
  if (t.type === 'wall') return false
  if (t.type === 'hiddenDoor') return !!t.cueId && state.recalledCues.includes(t.cueId)
  return true
}

function bfsFirstDir(state: GameState, target: Vec): Direction | null {
  const start = state.player
  if (start.x === target.x && start.y === target.y) return null
  const key = (x: number, y: number) => `${x},${y}`
  const prev = new Map<string, { x: number; y: number; dir: Direction }>()
  const seen = new Set([key(start.x, start.y)])
  const q: Vec[] = [start]
  while (q.length) {
    const cur = q.shift()!
    if (cur.x === target.x && cur.y === target.y) break
    for (const [dir, dv] of Object.entries(DIRS)) {
      const nx = cur.x + dv.x, ny = cur.y + dv.y
      const k = key(nx, ny)
      if (seen.has(k) || !walkable(state, nx, ny)) continue
      seen.add(k)
      prev.set(k, { x: cur.x, y: cur.y, dir: dir as Direction })
      q.push({ x: nx, y: ny })
    }
  }
  const tk = key(target.x, target.y)
  if (!prev.has(tk)) return null
  let path: Direction[] = []
  let cx = target.x, cy = target.y
  while (!(cx === start.x && cy === start.y)) {
    const p = prev.get(key(cx, cy))!
    path.unshift(p.dir)
    cx = p.x; cy = p.y
  }
  return path[0] ?? null
}

function playFloor(state: GameState, maxSteps = 3000): boolean {
  for (let i = 0; i < maxSteps; i++) {
    const exit = state.dungeon.exit
    if (state.player.x === exit.x && state.player.y === exit.y) return true
    // 1. if exit reachable, go
    let dir = bfsFirstDir(state, exit)
    if (dir) {
      const events = movePlayer(state, dir)
      if (events.some((e) => e.type === 'exit')) return true
      continue
    }
    // 2. recall a held cue that reveals a door (any unrecalled held cue)
    const held = state.heldCues.filter((c) => !state.recalledCues.includes(c))
    if (held.length) { recallMemory(state, held[0]); continue }
    // 3. go to nearest uncollected shard
    const shards = state.dungeon.shards.filter((s) => !s.collected)
    if (shards.length) {
      shards.sort((a, b) => (Math.abs(a.x - state.player.x) + Math.abs(a.y - state.player.y)) - (Math.abs(b.x - state.player.x) + Math.abs(b.y - state.player.y)))
      const target = shards[0]
      dir = bfsFirstDir(state, target)
      if (dir) {
        const events = movePlayer(state, dir)
        if (events.some((e) => e.type === 'exit')) return true
        continue
      }
      // shard unreachable: recall any held cue (even recalled? no) — tick to decay
      if (state.heldCues.length) {
        const cue = state.heldCues.find((c) => !state.recalledCues.includes(c))
        if (cue) { recallMemory(state, cue); continue }
      }
      tick(state)
      continue
    }
    // 4. no shards left, exit unreachable: tick (decay) and retry
    tick(state)
  }
  return false
}

describe('scripted playthrough', () => {
  it('clears floors across seeds', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const state = createGame({ seed, bossEvery: 3 })
      for (let f = 0; f < 3; f++) {
        const ok = playFloor(state)
        expect(ok, `seed ${seed} floor ${state.floor}`).toBe(true)
      }
    }
  })
})
