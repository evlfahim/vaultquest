import type { Direction } from '../core/game'

export const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
}

export function keyToDirection(key: string): Direction | null {
  return KEY_DIRECTIONS[key] ?? null
}

export function keyToRecallIndex(key: string): number | null {
  if (key >= '1' && key <= '9') return parseInt(key, 10) - 1
  return null
}

export function keyToAction(key: string): 'restart' | null {
  if (key === 'r' || key === 'R') return 'restart'
  return null
}

export const SWIPE_THRESHOLD = 20

export function swipeToDirection(dx: number, dy: number, threshold = SWIPE_THRESHOLD): Direction | null {
  if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return null
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}

export function isMoveKey(key: string): boolean {
  return keyToDirection(key) !== null
}
