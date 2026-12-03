import type { GameState, GameEvent } from '../core/game'
import { themeForFloor } from '../core/themes'

export class Hud {
  private floorEl: HTMLElement
  private memoryEl: HTMLElement
  private logEl: HTMLElement
  private statsEl: HTMLElement

  constructor(root: HTMLElement) {
    root.innerHTML = `
      <div class="hud-top">
        <span class="hud-floor"></span>
        <span class="hud-stats"></span>
      </div>
      <div class="hud-memory" aria-label="Memory cues"></div>
      <div class="hud-log" aria-label="Path log"></div>
    `
    this.floorEl = root.querySelector('.hud-floor')!
    this.statsEl = root.querySelector('.hud-stats')!
    this.memoryEl = root.querySelector('.hud-memory')!
    this.logEl = root.querySelector('.hud-log')!
  }

  update(state: GameState): void {
    this.floorEl.textContent = `Floor ${state.floor} · ${themeForFloor(state.floor).name}${state.dungeon.bossFloor ? ' · BOSS' : ''}`
    this.statsEl.textContent = `Turn ${state.turn} · ${state.stats.collected} collected / ${state.stats.recalled} recalled / ${state.stats.lost} lost`

    this.memoryEl.innerHTML = ''
    if (state.heldCues.length === 0) {
      const empty = document.createElement('span')
      empty.className = 'hud-memory-empty'
      empty.textContent = 'No memories held'
      this.memoryEl.appendChild(empty)
    }
    for (const cueId of state.heldCues) {
      const turns = state.cueTimers[cueId] ?? 0
      const max = state.decayTurns
      const pct = Math.max(0, Math.min(100, (turns / max) * 100))
      const chip = document.createElement('div')
      chip.className = 'hud-memory-chip'
      chip.innerHTML = `
        <span class="hud-memory-id">${cueId}</span>
        <span class="hud-memory-bar"><span class="hud-memory-fill" style="width:${pct}%"></span></span>
        <span class="hud-memory-turns">${turns}t</span>
      `
      this.memoryEl.appendChild(chip)
    }

    this.logEl.innerHTML = ''
    const recent = state.log.slice(-6).reverse()
    for (const line of recent) {
      const div = document.createElement('div')
      div.className = 'hud-log-line'
      div.textContent = line
      this.logEl.appendChild(div)
    }
  }

  pushEvent(ev: GameEvent): void {
    if (ev.message) {
      // log lines are pushed by the game state; this is a hook for transient flashes
      void ev
    }
  }
}
