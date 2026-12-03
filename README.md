# VaultQuest

A browser roguelike where every memory cue you collect reveals hidden doors and reroutes your path — memory is the core mechanic, not a decoration.

![VaultQuest desktop](docs/screenshots/desktop.png)
![VaultQuest mobile](docs/screenshots/mobile.png)

Procedurally generated dungeon floors, hidden doors gated by memory cues, decaying memories, boss floors, a meta shop with persistent unlocks, and three floor themes (vault, shrine, archive). Vanilla TypeScript + Canvas, no paid services, runs fully offline.

## Why VaultQuest

| | Generic roguelikes | Icebreaker-style memory minigames | Giochini-style endless roguelikes | **VaultQuest** |
|---|---|---|---|---|
| Memory | Cosmetic collectible | A separate reflex/memory minigame | Absent | **Single unifying mechanic** — every cue changes the dungeon's topology |
| Dungeon | Static layout | Static | Endless, obstacle/key-driven | Procedural floors **re-routed by player memory** |
| Progression | Run-based | Run-based | Endless | Run-based + persistent meta shop |

- Generic roguelikes treat memory as a cosmetic collectible — here, each memory changes the dungeon's topology.
- Icebreaker's reflex/memory minigame collection — here, memory is the single unifying mechanic across the whole run.
- Giochini's endless roguelike — here, procedural rooms are re-routed by player memory, not just obstacles and keys.

## Features

- Procedurally generated dungeon floors with hidden doors that only appear when the matching memory cue is held
- Memory system: collect memory shards that act as cues; recalling one reveals/reroutes paths, unlocks shortcuts, or re-opens sealed rooms
- Memory decay: cues fade over turns, forcing strategic recall timing
- Run-based progression with a meta shop (persistent unlocks via localStorage)
- Multiple floor themes (vault, shrine, archive) with distinct palettes
- Turn-based grid movement with keyboard and touch controls
- Boss floors gated by memory-locked doors
- Run summary screen with memory stats (cues collected, recalled, lost)
- Accessible HUD: memory bar, floor counter, path log
- Vanilla TypeScript + Canvas, no paid services, runs fully offline

## Install and run

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`).

Other scripts:

```bash
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build locally
```

## Tests

```bash
npm test          # run the full vitest suite once
npm run test:watch
```

Tests live in `test/` and cover dungeon generation invariants, movement/collision, memory collect/recall/decay, boss gating, meta shop persistence, run summary stats, themes, audio mapping, input mapping, and a scripted playthrough.

## How to play

- **Arrow keys / WASD** — move
- **1–9** — recall the Nth held memory cue (reveals matching hidden doors)
- **R** — open the run summary (press R / Enter / Escape or the **New Run** button to start a fresh run)
- Touch: swipe on the canvas or use the on-screen D-pad; tap cue chips to recall

Collect memory shards, recall cues to reveal hidden doors, reach the exit, and survive the boss floors. Held cues decay over turns — recall at the right moment.

## Architecture

```
src/core/   framework-free game logic (no DOM/Canvas imports)
src/ui/     Canvas renderer, HUD, audio, effects, input, shop, summary (thin adapters)
test/       vitest unit tests for core + input/audio mapping
```

`src/core` is a pure state machine: `createGame`, `movePlayer`, `recallMemory`, `tick`, plus `generateDungeon`, `summarizeRun`, `themeForFloor`/`paletteForFloor`, and the meta-shop helpers (`buyItem`, `derivedUpgrades`, `saveMeta`/`loadMeta`). Every state-changing call returns a list of `GameEvent`s the UI can react to (sound, flashes, log lines).

## Turning the core into a plugin

The core has zero DOM/Canvas dependencies, so any host can drive it — a web page, an Electron app, a Discord bot, a game jam jam.

1. Import the core (e.g. `import { createGame, movePlayer, recallMemory, tick } from './src/core/game'`).
2. Create a game and mutate it through the state machine:

```ts
import { createGame, movePlayer, recallMemory, tick } from './src/core/game'

const state = createGame({ seed: 1234 })

// on input:
const events = movePlayer(state, 'up')
for (const ev of events) {
  // render, play sound, log — your UI's job
}

// recall a held cue:
const recallEvents = recallMemory(state, state.heldCues[0])

// advance a turn without moving:
const tickEvents = tick(state)
```

3. Supply your own renderer/UI: read `state.dungeon.tiles`, `state.player`, `state.heldCues`, `state.cueTimers`, `state.stats`, `state.floor`, etc., and draw however you like. Use `paletteForFloor(state.floor)` for the active theme, `summarizeRun(state)` for end-of-run stats, and `saveMeta`/`loadMeta` with your own storage adapter for persistence.

Because the core is framework-free, you can also package `src/core` as a library (e.g. an npm package or ES module) and import it from any host.

## Meta progression

Gold is earned per floor cleared and spent in the meta shop (lingering memory, vault charm, deep focus). Progress persists in `localStorage` under `vaultquest-meta-v1`.
