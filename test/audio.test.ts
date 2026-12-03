import { describe, it, expect } from 'vitest'
import { soundForEvent } from '../src/ui/audio'

describe('soundForEvent', () => {
  it('maps events to cues', () => {
    expect(soundForEvent({ type: 'shard' })).toBe('shard')
    expect(soundForEvent({ type: 'recall' })).toBe('recall')
    expect(soundForEvent({ type: 'door-revealed' })).toBe('door')
    expect(soundForEvent({ type: 'cue-lost' })).toBe('lost')
    expect(soundForEvent({ type: 'floor-transition' })).toBe('transition')
    expect(soundForEvent({ type: 'exit' })).toBe('exit')
    expect(soundForEvent({ type: 'blocked' })).toBe('blocked')
    expect(soundForEvent({ type: 'move' })).toBe('move')
    expect(soundForEvent({ type: 'cue-decay' })).toBe('none')
  })
})
