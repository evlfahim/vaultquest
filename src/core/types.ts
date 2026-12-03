export interface Vec {
  x: number
  y: number
}

export type TileType = 'wall' | 'floor' | 'hiddenDoor'

export interface Tile {
  type: TileType
  /** cue id for hidden doors */
  cueId?: string
}

export interface Room {
  id: number
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
}

export interface Shard {
  id: string
  cueId: string
  x: number
  y: number
  collected: boolean
}

export interface HiddenDoor {
  id: string
  cueId: string
  x: number
  y: number
  revealed: boolean
}

export interface Dungeon {
  bossFloor?: boolean
  bossDoor?: HiddenDoor
  width: number
  height: number
  tiles: Tile[][]
  rooms: Room[]
  shards: Shard[]
  doors: HiddenDoor[]
  spawn: Vec
  exit: Vec
  seed: number
}

export interface DungeonOptions {
  width?: number
  height?: number
  roomCount?: number
  seed?: number
  bossFloor?: boolean
}
