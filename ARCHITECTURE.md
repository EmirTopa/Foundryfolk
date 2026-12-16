# Architecture
A plain serialisable Game owns the 64×64 grid and all work. The simulation advances at 10 Hz. React reads snapshots on a throttled refresh and sends commands. Canvas paints visible tiles from the same state. Camera and selection stay outside the save. One versioned localStorage slot captures work between ticks.

## Milestones
1. Verify seeded terrain, A* and hauling. Preview the clearing, controls and artwork in Chrome.
2. Verify construction, cancellation, processing, objective and mid-job saves with Vitest.
3. Play the production build offline through completion with Playwright and inspect opening, construction and settlement screenshots.

## Implementation map

- src/types.ts describes the saveable state and prices.
- src/world.ts builds terrain and deposits. src/pathfinding.ts finds four-direction routes around water.
- src/sim.ts treats marked tiles, orders and mill queues as shared work. A settler holds the exclusive claim. Capacity accounts for deliveries, refunds and pending output.
- src/main.tsx owns browser input, the fixed-step accumulator and React bridge. src/camera.ts converts between pixels and tiles.
- src/ground.ts caches visible ground in eight-tile chunks. src/render.ts paints resources, buildings and workers. src/UI.tsx and src/ui.css provide the HUD.
- src/save.ts encodes version 1 as JSON. The browser stores it under foundryfolk.save.
