import type { GameState } from '../core/game'
import type { Dungeon } from '../core/types'

export interface Palette {
  bg: string
  wall: string
  floor: string
  hiddenDoor: string
  revealedDoor: string
  player: string
  shard: string
  exit: string
  bossDoor: string
}

export const PALETTES: Record<string, Palette> = {
  vault: {
    bg: '#0d0f14',
    wall: '#2a2f3d',
    floor: '#171b26',
    hiddenDoor: '#6b4fa1',
    revealedDoor: '#3f8f5f',
    player: '#ffd166',
    shard: '#7ee0d2',
    exit: '#ff6b6b',
    bossDoor: '#c0392b',
  },
}

export function paletteForFloor(floor: number): Palette {
  // theme selection hook; all floors use vault palette for now
  void floor
  return PALETTES.vault
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private tileSize: number

  constructor(canvas: HTMLCanvasElement, tileSize = 24) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.tileSize = tileSize
  }

  resize(dungeon: Dungeon): void {
    this.canvas.width = dungeon.width * this.tileSize
    this.canvas.height = dungeon.height * this.tileSize
  }

  draw(state: GameState): void {
    const d = state.dungeon
    this.resize(d)
    const ctx = this.ctx
    const ts = this.tileSize
    const pal = paletteForFloor(state.floor)

    ctx.fillStyle = pal.bg
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    for (let y = 0; y < d.height; y++) {
      for (let x = 0; x < d.width; x++) {
        const tile = d.tiles[y][x]
        const px = x * ts
        const py = y * ts
        if (tile.type === 'wall') {
          ctx.fillStyle = pal.wall
          ctx.fillRect(px, py, ts, ts)
        } else {
          ctx.fillStyle = pal.floor
          ctx.fillRect(px, py, ts, ts)
        }
        if (tile.type === 'hiddenDoor') {
          const door = d.doors.find((dd) => dd.x === x && dd.y === y)
          const revealed = door?.revealed ?? false
          const isBoss = door?.cueId === 'boss'
          ctx.fillStyle = revealed ? pal.revealedDoor : isBoss ? pal.bossDoor : pal.hiddenDoor
          ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4)
          if (!revealed) {
            ctx.fillStyle = 'rgba(255,255,255,0.25)'
            ctx.fillRect(px + ts / 2 - 1, py + 4, 2, ts - 8)
          }
        }
      }
    }

    // exit
    const ex = d.exit.x * ts
    const ey = d.exit.y * ts
    ctx.fillStyle = pal.exit
    ctx.beginPath()
    ctx.arc(ex + ts / 2, ey + ts / 2, ts * 0.32, 0, Math.PI * 2)
    ctx.fill()

    // shards
    for (const s of d.shards) {
      if (s.collected) continue
      const sx = s.x * ts + ts / 2
      const sy = s.y * ts + ts / 2
      ctx.fillStyle = pal.shard
      ctx.beginPath()
      ctx.moveTo(sx, sy - ts * 0.3)
      ctx.lineTo(sx + ts * 0.3, sy)
      ctx.lineTo(sx, sy + ts * 0.3)
      ctx.lineTo(sx - ts * 0.3, sy)
      ctx.closePath()
      ctx.fill()
    }

    // player
    const px = state.player.x * ts
    const py = state.player.y * ts
    ctx.fillStyle = pal.player
    ctx.beginPath()
    ctx.arc(px + ts / 2, py + ts / 2, ts * 0.34, 0, Math.PI * 2)
    ctx.fill()
  }
}
