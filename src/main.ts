import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')
if (app) {
  app.innerHTML = `<h1>VaultQuest</h1><p>A browser roguelike where memory is the mechanic.</p>`
}
