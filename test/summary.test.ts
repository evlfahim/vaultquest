import { describe, it, expect } from 'vitest'
import { createGame, movePlayer, recallMemory, tick } from '../src/core/game'
import { summarizeRun } from '../src/core/summary'

describe('run summary', () => {
  it('accumulates stats across floors and recall/loss', () => {
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5, decayTurns: 3 })
    s.heldCues.push('cue-a'); s.cueTimers['cue-a'] = 3
    s.heldCues.push('cue-b'); s.cueTimers['cue-b'] = 3
    recallMemory(s, 'cue-a')
    tick(s); tick(s); tick(s) // cue-a lost? recalled cue still decays
    const sum = summarizeRun(s)
    expect(sum.collected).toBe(0) // no shards collected yet
    expect(sum.recalled).toBe(1)
    expect(sum.lost).toBeGreaterThanOrEqual(1)
    expect(sum.turns).toBeGreaterThan(0)
    expect(sum.floorsCleared).toBe(0)
  })

  it('recall rate and retention rate are computed correctly', () => {
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5 })
    s.stats = { collected: 4, recalled: 2, lost: 1 }
    s.floor = 3
    s.turn = 50
    const sum = summarizeRun(s)
    expect(sum.floorsCleared).toBe(2)
    expect(sum.recallRate).toBeCloseTo(0.5)
    expect(sum.retentionRate).toBeCloseTo(2 / 3)
  })

  it('handles zero-collection run without divide-by-zero', () => {
    const s = createGame({ seed: 7, width: 30, height: 24, roomCount: 5 })
    const sum = summarizeRun(s)
    expect(sum.recallRate).toBe(0)
    expect(sum.retentionRate).toBe(0)
    expect(sum.floorsCleared).toBe(0)
  })
})
