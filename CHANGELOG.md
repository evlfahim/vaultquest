# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-03

First playable release.

### Added
- Procedurally generated dungeon floors with hidden doors that appear only when the matching memory cue is held
- Memory system: collect memory shards, recall cues to reveal/reroute paths, unlock shortcuts, or re-open sealed rooms
- Memory decay: held cues fade over turns, forcing strategic recall timing
- Run-based progression with a meta shop (lingering memory, vault charm, deep focus) persisted via localStorage
- Multiple floor themes (vault, shrine, archive) with distinct palettes
- Turn-based grid movement with keyboard and touch controls
- Boss floors gated by memory-locked doors
- Run summary screen with memory stats (cues collected, recalled, lost)
- Accessible HUD: memory bar, floor counter, path log
- Framework-free `src/core` state machine (`createGame`, `movePlayer`, `recallMemory`, `tick`) with event emission, designed to be reused as a plugin
- Canvas renderer, HUD, audio cues, glitch/memory-flash effects, responsive layout
- Vitest suite covering generation invariants, movement/collision, memory decay, boss gating, persistence, summary stats, themes, input/audio mapping, and a scripted playthrough
