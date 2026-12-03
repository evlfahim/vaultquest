import type { GameEvent } from '../core/game'

/** Pure mapping from game events to sound cues (testable, no DOM). */
export type SoundCue = 'move' | 'shard' | 'recall' | 'door' | 'lost' | 'transition' | 'exit' | 'blocked' | 'none'

export function soundForEvent(ev: GameEvent): SoundCue {
  switch (ev.type) {
    case 'shard': return 'shard'
    case 'recall': return 'recall'
    case 'door-revealed': return 'door'
    case 'cue-lost': return 'lost'
    case 'floor-transition': return 'transition'
    case 'exit': return 'exit'
    case 'blocked': return 'blocked'
    case 'move': return 'move'
    default: return 'none'
  }
}

interface Tone { freq: number; dur: number; type: OscillatorType; gain: number }

const TONES: Record<Exclude<SoundCue, 'none'>, Tone> = {
  move: { freq: 220, dur: 0.05, type: 'square', gain: 0.03 },
  blocked: { freq: 90, dur: 0.08, type: 'sawtooth', gain: 0.04 },
  shard: { freq: 660, dur: 0.12, type: 'sine', gain: 0.06 },
  recall: { freq: 520, dur: 0.16, type: 'triangle', gain: 0.07 },
  door: { freq: 780, dur: 0.18, type: 'sine', gain: 0.07 },
  lost: { freq: 160, dur: 0.25, type: 'sine', gain: 0.06 },
  transition: { freq: 440, dur: 0.22, type: 'triangle', gain: 0.07 },
  exit: { freq: 880, dur: 0.3, type: 'sine', gain: 0.08 },
}

/** Tiny WebAudio synth; safe no-op when AudioContext is unavailable. */
export class AudioCue {
  private ctx: AudioContext | null = null
  enabled = true

  private ensure(): AudioContext | null {
    if (!this.enabled) return null
    if (this.ctx) return this.ctx
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    try { this.ctx = new AC() } catch { return null }
    return this.ctx
  }

  play(cue: SoundCue): void {
    if (cue === 'none') return
    const ctx = this.ensure()
    if (!ctx) return
    if (ctx.state === 'suspended') void ctx.resume()
    const t = TONES[cue]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = t.type
    osc.frequency.value = t.freq
    gain.gain.setValueAtTime(t.gain, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t.dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + t.dur)
  }

  playEvents(events: GameEvent[]): void {
    for (const ev of events) this.play(soundForEvent(ev))
  }
}
