# G0233 — CLOCK ROOM

An atmospheric 2D browser-based **Horror / Puzzle** game where you are trapped inside an abandoned manor of frozen timepieces. Inspect hidden clues by lantern light, set the antique clock hands to the exact target hours, and escape through four levels before the unseen horror presence reaches you.

## Game Information

- **Game ID:** G0233
- **Title:** CLOCK ROOM
- **Genre:** Horror / Puzzle
- **Difficulty:** Easy
- **Core Mechanic:** Clock Puzzle + Approaching Unseen Threat

## Features

- **4 Complete Playable Levels:**
  1. **Level 1 — The Stopped Pendulum** *(Entry Hall)*: Combine scratched Roman numerals and broken timepiece clues (`03:15`).
  2. **Level 2 — The Mirror Reflection** *(Dusty Parlor)*: Deduce the true hour from a mirrored clock reflection (`08:40`).
  3. **Level 3 — The Three Bells of Midnight** *(Clockmaker's Study)*: Unlock three sequential brass seals (`01:30`, `06:45`, `11:05`).
  4. **Level 4 — The Final Escape** *(Inner Clockwork Sanctum)*: Halt the cursed gears (`04:50`) and strike Midnight (`12:00`) to throw open the final gate.
- **Full Game Flow:** Loading Screen, Main Menu, Story Introduction, How to Play, Level Selection, Settings & Sound Controls, Pause/Resume/Restart, Level Clear, Final Escape Victory, Game Over, and Credits.
- **Interactive 2D Canvas Room & Clock:** Cursor-following lantern light, dust motes, drifting fog, flickering lighting, rotating Sanctum gears, creeping crimson threat eyes, and draggable Roman-numeral clock hands (plus fine-tune buttons).
- **Procedural Web Audio API Engine:** Zero external audio files required — dynamic ticking, heartbeat acceleration, creaking footsteps, ambient horror drone, bell tolls, and volume/mute controls.
- **Persistent Progress:** Saves unlocked levels, best times, and preferences in `localStorage`.

## How to Run

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox) or serve the folder via any static HTTP server / GitHub Pages.

## Project Structure

```text
Clock Room/
├── index.html          # Main game layout & all UI screens
├── css/
│   └── style.css       # Horror theme, animations, responsive HUD
├── js/
│   ├── audio.js        # Procedural Web Audio API horror sound engine
│   ├── levels.js       # 4 playable level definitions, clues & pacing
│   ├── roomRenderer.js # 2D Canvas room, lighting, particles & hotspots
│   ├── clockWidget.js  # Interactive draggable antique clock canvas
│   └── game.js         # State machine, threat loop, save/load & UI logic
└── README.md
```
