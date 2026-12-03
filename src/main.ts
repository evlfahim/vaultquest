import './style.css'
import { createGame, movePlayer, recallMemory, type GameState, type Direction } from './core/game'
import { CanvasRenderer } from './ui/renderer'
import { Hud } from './ui/hud'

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
    </section>
    <aside class="side">
      <div id="hud"></div>
      <div id="cue-buttons" class="cue-buttons" aria-label="Recall memories"></div>
      <div class="controls-hint">Arrow keys / WASD to move · 1-9 to recall · R to restart</div>
    </aside>
  </main>
`

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!
const hudRoot = document.querySelector<HTMLElement>('#hud')!
const cueButtons = document.querySelector<HTMLElement>('#cue-buttons')!

const renderer = new CanvasRenderer(canvas, 24)
const hud = new Hud(hudRoot)

let state: GameState = createGame()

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

function pushLog(events: { message?: string }[]): void {
  for (const ev of events) if (ev.message) state.log.push(ev.message)
}

function doMove(dir: Direction): void {
  const events = movePlayer(state, dir)
  pushLog(events)
  for (const ev of events) hud.pushEvent(ev)
  render()
}

function doRecall(cueId: string): void {
  const events = recallMemory(state, cueId)
  pushLog(events)
  for (const ev of events) hud.pushEvent(ev)
  render()
}

function restart(): void {
  state = createGame()
  render()
}

const keyMap: Record<string, Direction> = {
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
}

window.addEventListener('keydown', (e) => {
  const dir = keyMap[e.key]
  if (dir) {
    e.preventDefault()
    doMove(dir)
    return
  }
  if (e.key >= '1' && e.key <= '9') {
    const idx = parseInt(e.key, 10) - 1
    const cueId = state.heldCues[idx]
    if (cueId) doRecall(cueId)
    return
  }
  if (e.key === 'r' || e.key === 'R') restart()
})

// touch controls: swipe on canvas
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
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return
  if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left')
  else doMove(dy > 0 ? 'down' : 'up')
}, { passive: true })

render()
