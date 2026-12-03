import './style.css'
import { createGame, movePlayer, recallMemory, type GameState, type Direction } from './core/game'
import { CanvasRenderer } from './ui/renderer'
import { Hud } from './ui/hud'
import { keyToDirection, keyToRecallIndex, keyToAction, swipeToDirection } from './ui/input'
import { loadMeta, saveMeta, derivedUpgrades, recordFloorCleared, recordRunEnd, type MetaState } from './core/meta'
import { Shop } from './ui/shop'
import { SummaryScreen } from './ui/summary'
import { summarizeRun } from './core/summary'
import { AudioCue } from './ui/audio'
import { Effects } from './ui/effects'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('#app missing')

app.innerHTML = `
  <header class="app-header">
    <h1>VaultQuest</h1>
    <p class="tagline">Memory is the mechanic.</p>
  </header>
  <main class="layout">
    <section class="stage">
      <canvas id="game-canvas" aria-label="VaultQuest dungeon"></canvas>
      <div class="dpad" role="group" aria-label="Movement controls">
        <button class="dpad-btn dpad-up" data-dir="up" aria-label="Move up">▲</button>
        <button class="dpad-btn dpad-left" data-dir="left" aria-label="Move left">◀</button>
        <button class="dpad-btn dpad-right" data-dir="right" aria-label="Move right">▶</button>
        <button class="dpad-btn dpad-down" data-dir="down" aria-label="Move down">▼</button>
      </div>
    </section>
    <aside class="side">
      <div id="hud"></div>
      <div id="cue-buttons" class="cue-buttons" aria-label="Recall memories"></div>
      <div id="shop" class="shop" aria-label="Meta shop"></div>
      <button id="end-run" class="end-run-btn" type="button">End Run</button>
      <div class="controls-hint">Arrow keys / WASD to move · 1-9 to recall · R for run summary · swipe or D-pad on touch</div>
    </aside>
  </main>
  <div id="summary" class="summary" aria-hidden="true"></div>
`

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!
const hudRoot = document.querySelector<HTMLElement>('#hud')!
const cueButtons = document.querySelector<HTMLElement>('#cue-buttons')!

const renderer = new CanvasRenderer(canvas, 24)
const hud = new Hud(hudRoot)
const audio = new AudioCue()
const effects = new Effects(canvas, document.querySelector<HTMLElement>('.stage')!)
const muteBtn = document.createElement('button')
muteBtn.className = 'mute-btn'
muteBtn.type = 'button'
muteBtn.textContent = '🔊 Sound'
muteBtn.setAttribute('aria-pressed', 'true')
muteBtn.addEventListener('click', () => {
  audio.enabled = !audio.enabled
  muteBtn.textContent = audio.enabled ? '🔊 Sound' : '🔇 Muted'
  muteBtn.setAttribute('aria-pressed', String(audio.enabled))
})
document.querySelector('.stage')!.appendChild(muteBtn)

let meta: MetaState = loadMeta(localStorage)
const summaryScreen = new SummaryScreen(document.querySelector<HTMLElement>('#summary')!)
const shop = new Shop(document.querySelector<HTMLElement>('#shop')!, meta, () => {
  saveMeta(localStorage, meta)
  shop.update()
})

let runRecorded = false

function startRun(): GameState {
  runRecorded = false
  const up = derivedUpgrades(meta, 25)
  return createGame({ decayTurns: up.decayTurns, maxHeldCues: up.maxHeldCues })
}

let state: GameState = startRun()

function render(): void {
  renderer.draw(state)
  hud.update(state)
  renderCueButtons()
}

function renderCueButtons(): void {
  cueButtons.innerHTML = ''
  state.heldCues.forEach((cueId, i) => {
    const btn = document.createElement('button')
    btn.className = 'cue-btn'
    btn.textContent = `${i + 1} · ${cueId}`
    btn.addEventListener('click', () => doRecall(cueId))
    cueButtons.appendChild(btn)
  })
}

function pushLog(events: { message?: string; type?: string; floor?: number }[]): void {
  for (const ev of events) {
    if (ev.message) state.log.push(ev.message)
    if (ev.type === 'floor-transition' && ev.floor !== undefined) {
      const up = derivedUpgrades(meta, 25)
      recordFloorCleared(meta, ev.floor - 1, up.goldPerFloor)
      saveMeta(localStorage, meta)
      shop.update()
    }
  }
}

function doMove(dir: Direction): void {
  const events = movePlayer(state, dir)
  pushLog(events)
  audio.playEvents(events)
  effects.handleEvents(events)
  for (const ev of events) hud.pushEvent(ev)
  shop.update()
render()
}

function doRecall(cueId: string): void {
  const events = recallMemory(state, cueId)
  pushLog(events)
  audio.playEvents(events)
  effects.handleEvents(events)
  for (const ev of events) hud.pushEvent(ev)
  shop.update()
render()
}

function showSummary(): void {
  if (!runRecorded) {
    recordRunEnd(meta)
    runRecorded = true
  }
  saveMeta(localStorage, meta)
  summaryScreen.show(summarizeRun(state), () => {
    state = startRun()
    summaryScreen.hide()
    shop.update()
    render()
  })
}

function restart(): void {
  if (summaryScreenVisible()) {
    state = startRun()
    summaryScreen.hide()
    shop.update()
    render()
    return
  }
  showSummary()
}

function summaryScreenVisible(): boolean {
  return document.querySelector('#summary')?.classList.contains('summary-visible') ?? false
}

window.addEventListener('keydown', (e) => {
  if (summaryScreenVisible()) {
    if (keyToAction(e.key) === 'restart' || e.key === 'Enter' || e.key === 'Escape') restart()
    return
  }
  const dir = keyToDirection(e.key)
  if (dir) {
    e.preventDefault()
    doMove(dir)
    return
  }
  const idx = keyToRecallIndex(e.key)
  if (idx !== null) {
    const cueId = state.heldCues[idx]
    if (cueId) doRecall(cueId)
    return
  }
  if (keyToAction(e.key) === 'restart') restart()
})

// touch: swipe on canvas
let touchStart: { x: number; y: number } | null = null
canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0]
  touchStart = { x: t.clientX, y: t.clientY }
}, { passive: true })
canvas.addEventListener('touchend', (e) => {
  if (!touchStart) return
  const t = e.changedTouches[0]
  const dx = t.clientX - touchStart.x
  const dy = t.clientY - touchStart.y
  touchStart = null
  const dir = swipeToDirection(dx, dy)
  if (dir) doMove(dir)
}, { passive: true })

// touch: on-screen D-pad
document.querySelectorAll<HTMLButtonElement>('.dpad-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dir = btn.dataset.dir as Direction | undefined
    if (dir) doMove(dir)
  })
})

document.querySelector<HTMLButtonElement>('#end-run')!.addEventListener('click', showSummary)
shop.update()
render()
