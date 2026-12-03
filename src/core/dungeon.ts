import type { Dungeon, DungeonOptions, Room, Shard, Tile, Vec } from './types'
import { mulberry32, randInt } from './rng'

function overlaps(a: Room, b: Room, pad: number): boolean {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  )
}

function carveRoom(tiles: string[][], room: Room): void {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      tiles[y][x] = 'floor'
    }
  }
}

export function generateDungeon(opts: DungeonOptions = {}): Dungeon {
  const width = opts.width ?? 40
  const height = opts.height ?? 30
  const roomCount = opts.roomCount ?? 7
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9)
  const bossFloor = opts.bossFloor ?? false
  const rng = mulberry32(seed)

  const tiles: string[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => 'wall')
  )

  // Place rooms
  const rooms: Room[] = []
  let attempts = 0
  while (rooms.length < roomCount && attempts < 500) {
    attempts++
    const w = randInt(rng, 4, 8)
    const h = randInt(rng, 3, 6)
    const x = randInt(rng, 1, width - w - 2)
    const y = randInt(rng, 1, height - h - 2)
    const room: Room = { id: rooms.length, x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) }
    if (rooms.some((r) => overlaps(r, room, 1))) continue
    rooms.push(room)
  }

  for (const r of rooms) carveRoom(tiles, r)

  // Connect rooms in sequence (spanning tree) via corridors
  const corridorTiles: Vec[] = []
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1]
    const b = rooms[i]
    // corridor from center of a to center of b
    let { x, y } = { x: a.cx, y: a.cy }
    const horizontalFirst = rng() < 0.5
    const path: Vec[] = []
    if (horizontalFirst) {
      while (x !== b.cx) {
        x += Math.sign(b.cx - x)
        path.push({ x, y })
      }
      while (y !== b.cy) {
        y += Math.sign(b.cy - y)
        path.push({ x, y })
      }
    } else {
      while (y !== b.cy) {
        y += Math.sign(b.cy - y)
        path.push({ x, y })
      }
      while (x !== b.cx) {
        x += Math.sign(b.cx - x)
        path.push({ x, y })
      }
    }
    for (const p of path) {
      if (tiles[p.y][p.x] === 'wall') tiles[p.y][p.x] = 'floor'
      // only corridor tiles that are not inside any room are candidates for doors
      const inRoom = rooms.some((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h)
      if (!inRoom) corridorTiles.push(p)
    }
  }

  // Hidden doors: pick corridor tiles, one per cue
  const doors: Dungeon['doors'] = []
  const shards: Shard[] = []
  const doorCount = Math.min(3, Math.max(1, Math.floor(rooms.length / 2)))
  const candidates = [...corridorTiles]
  // shuffle candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  const used = new Set<string>()
  for (let i = 0; i < doorCount && candidates.length > 0; i++) {
    const tile = candidates.find((c) => !used.has(`${c.x},${c.y}`))
    if (!tile) break
    used.add(`${tile.x},${tile.y}`)
    const cueId = `cue-${i}`
    tiles[tile.y][tile.x] = 'hiddenDoor'
    doors.push({ id: `door-${i}`, cueId, x: tile.x, y: tile.y, revealed: false })
  }

  // Shards: one per door cue, placed in a room reachable from the spawn room
  // without crossing any hidden door (so every shard is collectible).
  const spawnRoom = rooms[0]
  const spawn: Vec = { x: spawnRoom.cx, y: spawnRoom.cy }
  const exitRoom = rooms[rooms.length - 1]
  const exit: Vec = { x: exitRoom.cx, y: exitRoom.cy }

  // BFS from spawn, treating hidden doors as blocked
  const reachable = new Set<string>()
  const q: Vec[] = [spawn]
  reachable.add(`${spawn.x},${spawn.y}`)
  while (q.length) {
    const cur = q.shift()!
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      const nx = cur.x + dx, ny = cur.y + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const k = `${nx},${ny}`
      if (reachable.has(k)) continue
      const t = tiles[ny][nx]
      if (t === 'wall' || t === 'hiddenDoor') continue
      reachable.add(k)
      q.push({ x: nx, y: ny })
    }
  }
  const reachableRooms = rooms.filter((r) => {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (reachable.has(`${x},${y}`)) return true
      }
    }
    return false
  })

  const freeTilesIn = (r: Room): Vec[] => {
    const free: Vec[] = []
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (tiles[y][x] === 'floor' && !(x === exit.x && y === exit.y) && reachable.has(`${x},${y}`)) free.push({ x, y })
      }
    }
    return free
  }

  for (let i = 0; i < doors.length; i++) {
    const cueId = doors[i].cueId
    let placed = false
    // prefer reachable rooms (spawn room first)
    const ordered = [spawnRoom, ...reachableRooms.filter((r) => r.id !== spawnRoom.id)]
    for (const r of ordered) {
      const free = freeTilesIn(r)
      if (free.length > 0) {
        const spot = free[Math.floor(rng() * free.length)]
        shards.push({ id: `shard-${i}`, cueId, x: spot.x, y: spot.y, collected: false })
        placed = true
        break
      }
    }
    if (!placed) {
      // fallback: place in spawn room (always reachable)
      shards.push({ id: `shard-${i}`, cueId, x: spawn.x, y: spawn.y, collected: false })
    }
  }

  // Boss floor: gate the exit room with a boss door requiring the 'boss' cue
  let bossDoor: Dungeon['doors'][number] | undefined
  if (bossFloor) {
    const exitRoom = rooms[rooms.length - 1]
    // find a floor tile adjacent to the exit room (outside it)
    const candidates = corridorTiles.filter((c) =>
      Math.abs(c.x - exitRoom.cx) <= exitRoom.w / 2 + 1 && Math.abs(c.y - exitRoom.cy) <= exitRoom.h / 2 + 1 &&
      (c.x < exitRoom.x || c.x >= exitRoom.x + exitRoom.w || c.y < exitRoom.y || c.y >= exitRoom.y + exitRoom.h)
    )
    // prefer corridor tiles directly adjacent to the exit room
    const adjacent = candidates.filter((c) =>
      (c.x === exitRoom.x - 1 || c.x === exitRoom.x + exitRoom.w) && c.y >= exitRoom.y && c.y < exitRoom.y + exitRoom.h ||
      (c.y === exitRoom.y - 1 || c.y === exitRoom.y + exitRoom.h) && c.x >= exitRoom.x && c.x < exitRoom.x + exitRoom.w
    )
    const pool = adjacent.length > 0 ? adjacent : candidates
    const spot = pool.length > 0 ? pool[Math.floor(rng() * pool.length)] : undefined
    if (spot) {
      tiles[spot.y][spot.x] = 'hiddenDoor'
      bossDoor = { id: 'boss-door', cueId: 'boss', x: spot.x, y: spot.y, revealed: false }
      doors.push(bossDoor)
      // boss shard placed in a reachable non-spawn, non-exit room (must be reachable before the boss door)
      const roomOrder = reachableRooms.filter((r) => r.id !== spawnRoom.id && r.id !== exitRoom.id)
      let bossPlaced = false
      for (const r of roomOrder) {
        const free = freeTilesIn(r)
        if (free.length > 0) {
          const s2 = free[Math.floor(rng() * free.length)]
          shards.push({ id: 'boss-shard', cueId: 'boss', x: s2.x, y: s2.y, collected: false })
          bossPlaced = true
          break
        }
      }
      if (!bossPlaced) {
        // fallback: spawn room (always reachable)
        shards.push({ id: 'boss-shard', cueId: 'boss', x: spawn.x, y: spawn.y, collected: false })
      }
    }
  }

  const tilesOut: Tile[][] = tiles.map((row) =>
    row.map((t) => ({ type: t as Tile['type'] }))
  )
  for (const d of doors) {
    tilesOut[d.y][d.x] = { type: 'hiddenDoor', cueId: d.cueId }
  }
  if (bossDoor) {
    tilesOut[bossDoor.y][bossDoor.x] = { type: 'hiddenDoor', cueId: 'boss' }
  }

  return {
    bossFloor,
    bossDoor,
    width,
    height,
    tiles: tilesOut,
    rooms,
    shards,
    doors,
    spawn,
    exit,
    seed,
  }
}
