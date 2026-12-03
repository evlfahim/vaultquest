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
  type: 'move' | 'blocked' | 'shard' | 'door-revealed' | 'floor-transition' | 'exit' | 'recall' | 'recall-failed' | 'cue-lost' | 'cue-decay'
  message?: string
  cueId?: string
  floor?: number
  turnsLeft?: number
}

export interface MemoryStats {
  collected: number
  recalled: number
  lost: number
}

export interface GameState {
  floor: number
  dungeon: Dungeon
  player: Vec
  heldCues: string[]
  cueTimers: Record<string, number>
  recalledCues: string[]
  stats: MemoryStats
  turn: number
  status: GameStatus
  log: string[]
  seed: number
  decayTurns: number
  bossEvery: number
  maxHeldCues: number
}

export interface GameOptions {
  seed?: number
  width?: number
  height?: number
  roomCount?: number
  maxFloors?: number
  decayTurns?: number
  bossEvery?: number
  maxHeldCues?: number
}

/** Default turns a held cue survives before fading. */
export const DEFAULT_DECAY_TURNS = 25
export const DEFAULT_BOSS_EVERY = 5

/** A floor is a boss floor when its number is a multiple of bossEvery. */
export function isBossFloor(floor: number, bossEvery: number): boolean {
  return floor > 0 && floor % bossEvery === 0
}

export function createGame(opts: GameOptions = {}): GameState {
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9)
  const bossEvery = opts.bossEvery ?? DEFAULT_BOSS_EVERY
  const dungeon = generateDungeon({ seed, width: opts.width, height: opts.height, roomCount: opts.roomCount, bossFloor: isBossFloor(1, bossEvery) })
  return {
    floor: 1,
    dungeon,
    player: { ...dungeon.spawn },
    heldCues: [],
    cueTimers: {},
    recalledCues: [],
    stats: { collected: 0, recalled: 0, lost: 0 },
    turn: 0,
    decayTurns: opts.decayTurns ?? DEFAULT_DECAY_TURNS,
    maxHeldCues: opts.maxHeldCues ?? 3,
    status: 'playing',
    log: ['Floor 1'],
    seed,
    bossEvery: opts.bossEvery ?? DEFAULT_BOSS_EVERY,
  }
}

function decayCues(state: GameState, events: GameEvent[]): void {
  const lost: string[] = []
  for (const cueId of [...state.heldCues]) {
    const t = (state.cueTimers[cueId] ?? 0) - 1
    if (t <= 0) {
      lost.push(cueId)
      delete state.cueTimers[cueId]
      events.push({ type: 'cue-lost', cueId, message: `Memory ${cueId} faded` })
    } else {
      state.cueTimers[cueId] = t
      events.push({ type: 'cue-decay', cueId, turnsLeft: t })
    }
  }
  for (const cueId of lost) {
    state.heldCues = state.heldCues.filter((c) => c !== cueId)
    state.stats.lost++
    // if a lost cue was recalled this floor, its doors stay revealed (memory already spent)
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

function tryPickup(state: GameState, events: GameEvent[]): void {
  const shard = state.dungeon.shards.find((s) => !s.collected && s.x === state.player.x && s.y === state.player.y)
  if (!shard) return
  if (state.heldCues.includes(shard.cueId)) {
    // already holding this cue: shard is consumed (nothing to add)
    shard.collected = true
    events.push({ type: 'shard', cueId: shard.cueId, message: `Shard ${shard.id} (${shard.cueId})` })
  } else if (state.heldCues.length < state.maxHeldCues) {
    shard.collected = true
    state.heldCues.push(shard.cueId)
    state.cueTimers[shard.cueId] = state.decayTurns
    state.stats.collected++
    events.push({ type: 'shard', cueId: shard.cueId, message: `Shard ${shard.id} (${shard.cueId})` })
  } else {
    // memory full: do NOT consume the shard; surface a clear message
    events.push({ type: 'blocked', message: 'memory full', cueId: shard.cueId })
  }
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
  tryPickup(state, events)

  // exit reached
  const exit = state.dungeon.exit
  if (nx === exit.x && ny === exit.y) {
    events.push({ type: 'exit', message: 'Exit reached' })
    const next = nextFloor(state)
    events.push(...next)
  }

  decayCues(state, events)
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
    bossFloor: isBossFloor(nextFloorNum, state.bossEvery),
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
  state.stats.recalled++
  state.turn++
  events.push({ type: 'recall', cueId })
  for (const door of state.dungeon.doors) {
    if (door.cueId === cueId && !door.revealed) {
      door.revealed = true
      events.push({ type: 'door-revealed', cueId, message: `Door ${door.id} revealed` })
    }
  }
  decayCues(state, events)
  return events
}

/** Advance one turn without moving (decay hook for later steps). */
export function tick(state: GameState): GameEvent[] {
  if (state.status !== 'playing') return []
  state.turn++
  const events: GameEvent[] = []
  tryPickup(state, events)
  decayCues(state, events)
  return events
}
