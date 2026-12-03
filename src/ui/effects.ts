import type { GameEvent } from '../core/game'

/** Transient visual effects driven by game events (framework-free-ish DOM). */
export class Effects {
  private canvas: HTMLCanvasElement
  private flashEl: HTMLDivElement
  private flashTimer: number | null = null

  constructor(canvas: HTMLCanvasElement, root: HTMLElement) {
    this.canvas = canvas
    this.flashEl = document.createElement('div')
    this.flashEl.className = 'memory-flash'
    this.flashEl.setAttribute('aria-hidden', 'true')
    root.appendChild(this.flashEl)
  }

  flash(kind: 'recall' | 'shard' | 'door' | 'lost' | 'transition'): void {
    this.flashEl.className = `memory-flash memory-flash-${kind}`
    // restart animation
    void this.flashEl.offsetWidth
    this.flashEl.classList.add('memory-flash-active')
    if (this.flashTimer !== null) window.clearTimeout(this.flashTimer)
    this.flashTimer = window.setTimeout(() => {
      this.flashEl.classList.remove('memory-flash-active')
      this.flashTimer = null
    }, 450)
  }

  glitch(): void {
    this.canvas.classList.remove('glitch')
    void this.canvas.offsetWidth
    this.canvas.classList.add('glitch')
    window.setTimeout(() => this.canvas.classList.remove('glitch'), 350)
  }

  handleEvents(events: GameEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'recall') this.flash('recall')
      else if (ev.type === 'shard') this.flash('shard')
      else if (ev.type === 'door-revealed') this.flash('door')
      else if (ev.type === 'cue-lost') { this.flash('lost'); this.glitch() }
      else if (ev.type === 'floor-transition') this.flash('transition')
    }
  }
}
