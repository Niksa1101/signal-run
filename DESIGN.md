# Signal Run — sectors and patrols

Design brief informed by the [design-system skill](https://github.com/Donchitos/Claude-Code-Game-Studios/blob/main/.claude/skills/design-system/SKILL.md): player intent, system rules, dependencies, and QA cases.

- **Player experience:** plan a route by reading patrols in the moment, not by memorizing an orbit.
- **Loop:** enter sector → collect every cell → gate opens → extract. Failure restarts only the current sector. Final extraction ends the run.
- **Progression:** Dock (3 drones, 5 cells, 40s), Foundry (4 drones, 6 cells, 37s), Reactor (5 drones, 7 cells, 34s). Speed and patrol coverage increase. Hull refills at each sector.
- **Patrol rules:** drones choose random waypoints inside assigned zones; no teleporting or omniscient tracking. An expanding halo signals a new move before it starts. Patrol zones exclude the spawn and gate.
- **Visual language:** a different accent and layout per sector; emerald cells and coral threats stay consistent. The gate changes from locked gray to bright green, and the HUD echoes its state.
- **Dependencies:** keep pointer and keyboard steering, hull and timer. Disable movement during overlays. Use scene time so a hidden or interrupted tab does not unexpectedly consume a whole round.
- **QA:** test zone bounds, non-fixed routes, locked gate, damage, extraction, retry current sector, and full-run reset. Keep the board usable on narrow screens.

## Flight record redesign

Visual method adapted from [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0.

- Audit: bright pills and three separate HUD cards competed with the game; tracked caps, glow and dark gradients made all elements compete.
- Product: three short station escapes, for keyboard or touch.
- Character: precise, worn-in, tense.
- World: a paper flight record wrapped around a dark station survey.
- Moments: bright energy cells and the extraction gate; a warm drone indicator only during pursuit.
- Signature: the little survey ticks on the playfield's outer edges.
- Current patrol rules supersede the earlier sector-bound version: drones sample waypoints across the whole arena. At close range they pursue for at most 0.82s, break early if outdistanced, then roam for at least 2.65s. No patrol zones are drawn. Ship spawn starts clear.
