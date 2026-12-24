# Signal Run

A short arcade game in Phaser 3. Recover the energy cells in three sectors, dodge roaming drones, and reach extraction before time runs out.

![Signal Run illustration: a dark station map in a paper flight record frame, with a ship, energy cells and roaming drones](preview.svg)

## Play

**[Play Signal Run in your browser](https://niksa1101.github.io/signal-run/)** · No download or sign-in required.

To run locally, open `docs/index.html` in a browser. No build step; an internet connection is needed for the pinned Phaser 3.90.0 script.

| Input | How to steer |
| --- | --- |
| Keyboard | WASD or arrow keys |
| Mouse or touch | Click, tap, or drag to set a destination |

Collect every cell to open the gate. You have three hull points per sector. If you lose, you retry that sector rather than restarting the entire run.

Tap **Pause**, or press **P** or **Esc**, to stop the mission timer and movement. Use **Resume mission** or the same key to continue in place.

After clearing all three sectors, the finish screen shows your fastest total active flight time. Failed attempts do not add to that time. The record is saved in your browser on that device when local storage is available.

## How it works

- **Dock → Foundry → Reactor.** Each sector has a different layout, more drones, and less time.
- **Drone behavior.** Drones choose waypoints across the entire arena. Passing close triggers a brief chase; a high-contrast `!` marks each pursuing drone, and the status line announces how many are chasing. Drones break off at longer range and have a cooldown before chasing again.
- **Rendering.** The station grid and survey marks draw once per sector. The moving sprites and effects draw on a separate Phaser Graphics layer.
- **Controls.** Pointer and keyboard steering share the same capped movement speed, including diagonals.

## Project layout

```text
docs/index.html        Responsive interface and game entry point
docs/game.js           Phaser scene, sector state, controls, and rendering
docs/patrol.js         Patrol and pursuit logic
tests/                 Patrol, pursuit HUD, pause, and flight-record tests
DESIGN.md              Rules, design direction, and QA notes
preview.svg            README illustration
package.json           Test script and Node.js version requirement
```

Run `npm test` with Node.js 20+. There are no npm dependencies to install.

The public demo is served from `main` → `/docs` via GitHub Pages.

## Credits

AI-assisted prototype built with Phaser. The field-record redesign follows [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0); the sector design draws on the [Claude Code Game Studios design-system workflow](https://github.com/Donchitos/Claude-Code-Game-Studios).
