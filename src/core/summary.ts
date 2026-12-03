import type { GameState } from './game'

export interface RunSummary {
  floorsCleared: number
  turns: number
  collected: number
  recalled: number
  lost: number
  /** recalled / collected, 0..1 (0 when nothing collected) */
  recallRate: number
  /** recalled / (recalled + lost), 0..1 (0 when nothing recalled or lost) */
  retentionRate: number
}

export function summarizeRun(state: GameState): RunSummary {
  const floorsCleared = Math.max(0, state.floor - 1)
  const collected = state.stats.collected
  const recalled = state.stats.recalled
  const lost = state.stats.lost
  const recallRate = collected > 0 ? recalled / collected : 0
  const denom = recalled + lost
  const retentionRate = denom > 0 ? recalled / denom : 0
  return {
    floorsCleared,
    turns: state.turn,
    collected,
    recalled,
    lost,
    recallRate,
    retentionRate,
  }
}
