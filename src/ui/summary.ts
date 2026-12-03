import type { RunSummary } from '../core/summary'

export class SummaryScreen {
  private root: HTMLElement

  constructor(root: HTMLElement) {
    this.root = root
    root.innerHTML = `
      <div class="summary-card" role="dialog" aria-label="Run summary">
        <h2>Run Summary</h2>
        <div class="summary-grid"></div>
        <button class="summary-restart" type="button">New Run</button>
      </div>
    `
  }

  show(summary: RunSummary, onRestart: () => void): void {
    const grid = this.root.querySelector<HTMLElement>('.summary-grid')!
    grid.innerHTML = ''
    const pct = (n: number) => `${Math.round(n * 100)}%`
    const rows: [string, string][] = [
      ['Floors cleared', String(summary.floorsCleared)],
      ['Turns', String(summary.turns)],
      ['Cues collected', String(summary.collected)],
      ['Cues recalled', String(summary.recalled)],
      ['Cues lost', String(summary.lost)],
      ['Recall rate', pct(summary.recallRate)],
      ['Retention rate', pct(summary.retentionRate)],
    ]
    for (const [label, value] of rows) {
      const row = document.createElement('div')
      row.className = 'summary-row'
      const l = document.createElement('span')
      l.className = 'summary-label'
      l.textContent = label
      const v = document.createElement('span')
      v.className = 'summary-value'
      v.textContent = value
      row.appendChild(l)
      row.appendChild(v)
      grid.appendChild(row)
    }
    const btn = this.root.querySelector<HTMLButtonElement>('.summary-restart')!
    btn.onclick = onRestart
    this.root.classList.add('summary-visible')
  }

  hide(): void {
    this.root.classList.remove('summary-visible')
  }
}
