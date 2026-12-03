# VaultQuest

> A browser roguelike where every memory cue you collect reveals hidden doors and reroutes your path, turning memory into the core mechanic rather than a decoration.

Task: VaultQuest: browser roguelike where memory cues reveal hidden doors and reroute the path; better than generic roguelikes by making memory the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic roguelikes that treat memory as a cosmetic collectible — here, each memory changes the dungeon's topology
- Icebreaker's reflex/memory minigame collection — here, memory is the single unifying mechanic across the whole run
- Giochini's endless roguelike — here, procedural rooms are re-routed by player memory, not just obstacles and keys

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

## Stack
TypeScript + Vite + HTML5 Canvas, plain web (no engine), localStorage for meta progression

## Becoming a plugin
Core logic (dungeon gen, memory system, turn loop) lives in a framework-free src/core module with no DOM/Canvas imports; the Canvas renderer and UI are thin adapters. Wrap as a plugin by importing the core as a library (e.g., npm package or ES module) and supplying your own renderer/UI — the core exposes a pure game state machine (init, step, recallMemory, tick) with events, so any host (web, Electron, Discord bot, game jam jam) can drive it.

## Steps
- [x] 1. Scaffold project: npm create vite vaultquest -- --template vanilla-ts; add vitest; run npm install
- [x] 2. Write core types and dungeon generator (rooms, corridors, hidden doors, memory shards) in src/core; add unit tests for generation invariants (connectivity, hidden doors present)
- [x] 3. Implement turn loop and movement in src/core; test that movement, collision, and floor transitions work
- [x] 4. Implement memory system: collect, recall, decay; test reveal/reroute behavior and decay timing
- [x] 5. Add boss floor gating: hidden door requires specific memory cue; test locked/unlocked states
- [x] 6. Build Canvas renderer (grid, player, doors, shards, memory bar HUD) in src/ui; wire to core via events
- [x] 7. Add keyboard and touch controls; test input mapping
- [x] 8. Add meta shop and localStorage persistence (unlocks, upgrades); test save/load round-trip
- [x] 9. Add run summary screen with memory stats; test stat accumulation
- [x] 10. Add floor themes and palettes; verify visual variety
- [x] 11. Polish: glitch/memory-flash effects, audio cues, responsive layout
- [x] 12. Write README: how to run (npm run dev), how to test (npm test), and how to turn the core into a plugin (import src/core, drive the state machine, supply your own renderer)
- [x] 13. Fix memory-full pickup: don't consume the shard (or don't emit a mismatched 'blocked' event) when the cue can't be held; surface a clear 'memory full' message
- [ ] 14. Make showSummary() record the run only once per run (e.g., guard on run-end flag) so repeated R presses don't inflate the runs counter
- [ ] 15. Align README with actual R behavior (summary modal, restart via New Run) and fix the bossFloor modulo inconsistency between createGame and nextFloor
- [ ] 16. Verify a scripted/human playthrough can reach the exit and clear floors (not just random-walk), and confirm npm run preview works outside the sandbox
