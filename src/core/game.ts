import type { Dungeon, Vec } from './types'
import { generateDungeon } from './dungeon'

export type Direction = 'up' | 'down' | 'left' | 'right'

export const DIRS: Record<Direction, Vec> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

export type GameStatus = 'playing' | 'won'

export interface GameEvent {
  type: 'move' | 'blocked' | 'shard' | 'door-revealed' | 'floor-transition' | 'exit' | 'recall' | 'recall-failed'
  message?: string
  cueId?: string
  floor?: number
}

export interface GameState {
  floor: number
  dungeon: Dungeon
  player: Vec
  heldCues: string[]
  recalledCues: string[]
  turn: number
  status: GameStatus
  log: string[]
  seed: number
}

export interface GameOptions {
  seed?: number
  width?: number
  height?: number
  roomCount?: number
  maxFloors?: number
}

export function createGame(opts: GameOptions = {}): GameState {
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9)
  const dungeon = generateDungeon({ seed, width: opts.width, height: opts.height, roomCount: opts.roomCount })
  return {
    floor: 1,
    dungeon,
    player: { ...dungeon.spawn },
    heldCues: [],
    recalledCues: [],
    turn: 0,
    status: 'playing',
    log: ['Floor 1'],
    seed,
  }
}

function tileAt(state: GameState, x: number, y: number) {
  const d = state.dungeon
  if (x < 0 || y < 0 || x >= d.width || y >= d.height) return null
  return d.tiles[y][x]
}

function isDoorRevealed(state: GameState, cueId: string): boolean {
  return state.recalledCues.includes(cueId)
}

export function movePlayer(state: GameState, dir: Direction): GameEvent[] {
  if (state.status !== 'playing') return []
  const events: GameEvent[] = []
  const d = DIRS[dir]
  const nx = state.player.x + d.x
  const ny = state.player.y + d.y
  const tile = tileAt(state, nx, ny)

  if (!tile || tile.type === 'wall') {
    events.push({ type: 'blocked', message: 'wall' })
    state.turn++
    return events
  }
  if (tile.type === 'hiddenDoor') {
    if (!tile.cueId || !isDoorRevealed(state, tile.cueId)) {
      events.push({ type: 'blocked', message: 'hidden-door', cueId: tile.cueId })
      state.turn++
      return events
    }
  }

  state.player = { x: nx, y: ny }
  state.turn++
  events.push({ type: 'move' })

  // shard pickup
  const shard = state.dungeon.shards.find((s) => !s.collected && s.x === nx && s.y === ny)
  if (shard) {
    shard.collected = true
    if (!state.heldCues.includes(shard.cueId)) state.heldCues.push(shard.cueId)
    events.push({ type: 'shard', cueId: shard.cueId, message: `Shard ${shard.id} (${shard.cueId})` })
  }

  // exit reached
  const exit = state.dungeon.exit
  if (nx === exit.x && ny === exit.y) {
    events.push({ type: 'exit', message: 'Exit reached' })
    const next = nextFloor(state)
    events.push(...next)
  }

  return events
}

function nextFloor(state: GameState): GameEvent[] {
  const events: GameEvent[] = []
  const nextFloorNum = state.floor + 1
  const dungeon = generateDungeon({
    seed: state.seed + nextFloorNum * 7919,
    width: state.dungeon.width,
    height: state.dungeon.height,
    roomCount: state.dungeon.rooms.length,
  })
  state.floor = nextFloorNum
  state.dungeon = dungeon
  state.player = { ...dungeon.spawn }
  state.recalledCues = [] // doors reset per floor; held cues persist
  state.log.push(`Floor ${state.floor}`)
  events.push({ type: 'floor-transition', floor: state.floor, message: `Floor ${state.floor}` })
  return events
}

export function recallMemory(state: GameState, cueId: string): GameEvent[] {
  if (state.status !== 'playing') return []
  const events: GameEvent[] = []
  if (!state.heldCues.includes(cueId)) {
    events.push({ type: 'recall-failed', cueId, message: `No memory ${cueId}` })
    return events
  }
  if (state.recalledCues.includes(cueId)) {
    events.push({ type: 'recall-failed', cueId, message: `${cueId} already recalled` })
    return events
  }
  state.recalledCues.push(cueId)
  state.turn++
  events.push({ type: 'recall', cueId })
  for (const door of state.dungeon.doors) {
    if (door.cueId === cueId && !door.revealed) {
      door.revealed = true
      events.push({ type: 'door-revealed', cueId, message: `Door ${door.id} revealed` })
    }
  }
  return events
}

/** Advance one turn without moving (decay hook for later steps). */
export function tick(state: GameState): GameEvent[] {
  if (state.status !== 'playing') return []
  state.turn++
  return []
}
