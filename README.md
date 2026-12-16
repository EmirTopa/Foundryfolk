<h1 align="center">
  <img src="docs/foundryfolk.svg" width="100%" alt="Foundryfolk">
</h1>

<p align="center">
  <strong>Three settlers. A woodland clearing. Your first twenty planks.</strong><br>
  A small, single-player colony sim you can play offline in your browser.
</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> ·
  <a href="#your-first-settlement">First settlement</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#development">Development</a> ·
  <a href="GAME_DESIGN.md">Game design</a>
</p>

[![A working settlement with two cabins, a sawmill and 20 freshly sawn planks](screenshots/settlement.png)](screenshots/settlement.png)

You mark the trees, choose where the cabins go and decide how much wood to turn into planks. Ada, Rowan and Milo pick up the jobs, find a route around the water and carry each load home.

**Where you put the stockpile matters.** Tuck it between the trees and the stone outcrop and watch how much shorter the return trips get.

## Quick start

You'll need desktop Chrome, npm and Node.js 22.12 or later in the 22.x series.

```sh
git clone https://github.com/EmirTopa/Foundryfolk.git
cd Foundryfolk
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4174 --strictPort
```

Open **[Foundryfolk on localhost](http://127.0.0.1:4174/)** and choose **New game**. Keep the local server running while you play. Once the dependencies are installed, you can build and play without an internet connection.

> [!IMPORTANT]
> **Save before you close the tab.** There's one manual save slot. To pick up where you left off, restart the preview server at the same address and choose **Continue** in the same browser profile. Each save replaces the previous one.

## Your first settlement

| [![Ada, Rowan and Milo in the starting clearing](screenshots/opening.png)](screenshots/opening.png) | [![Settlers building cabins while others gather supplies](screenshots/construction.png)](screenshots/construction.png) |
| :---: | :---: |
| **The clearing** | **First foundations** |

1. **Place a stockpile.** It's free and holds 80 items. Pick a spot on open ground near the centre of the clearing.
2. **Gather supplies.** Drag **Harvest** over six trees and **Mine** over three grey stone deposits to the east. Watch the resource bar as the settlers return.
3. **Lay out two cabins and a sawmill.** You can place orders before the materials arrive. Inspect an unfinished building to cancel it and recover any reserved materials.
4. **Select the finished sawmill and click Queue 20.** Each log makes two planks. Leave ten wood for the mill after construction.

If the mill stalls with wood still in storage, check the space left for finished planks. A second free stockpile will get the queue moving again.

Once the settlement is established, keep building. Try spending eight planks and six stone on a warehouse for another 160 storage spaces. Your first twenty planks still count.

## Controls

| Action | Input |
| --- | --- |
| Inspect a tile, building or settler | Left click · click again to cycle through occupants |
| Find a settler | Click their portrait |
| Mark trees or deposits | Choose **Harvest** or **Mine**, then drag |
| Place a building | Choose a building, then click clear ground |
| Clear the active tool or selection | Right click or <kbd>Esc</kbd> |
| Pan | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or middle mouse drag |
| Zoom towards the pointer | Mouse wheel |
| Pause or resume | <kbd>Space</kbd> |
| Change speed | Choose 1× or 2× in the top bar |

## Development

The [simulation](src/sim.ts) runs at ten ticks per second, independently of React and Canvas. That means the settlers can finish a whole settlement in a headless test. The [renderer](src/render.ts) draws visible tiles and reuses cached ground artwork across frames.

[Architecture](ARCHITECTURE.md) · [Building costs and economy](GAME_DESIGN.md#economy) · [Playwright walkthrough](tests/game.spec.ts)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite with live reload |
| `npm test` | Run the Vitest simulation tests |
| `npm run build` | Type-check and build the production game into `dist/` |
| `npm run e2e` | Play through the production build in Chrome and refresh the [screenshots](screenshots/) |

Build before running Playwright. It starts a local server on port 4174 or reuses one already running there. The test uses a fresh browser context, separate from your save.

<details>
<summary><strong>What's been tested</strong></summary>

On 16 December 2026, the production build and nine unit tests passed on Windows with Node 22.24.0 and 25.2.1. The Chrome playthrough passed at 1280 × 800 with GPU acceleration disabled.

Playwright saved during construction, reloaded, continued, filled storage, added a stockpile, reached 20 planks, built a warehouse and checked zoom and pan. Browser networking was disabled during gameplay and enabled for local page loads. The test rejects external requests.

</details>

<details>
<summary><strong>Current limits</strong></summary>

- The desktop layout starts on one fixed 64 × 64 map. Linux hardware performance hasn't been benchmarked.
- Water blocks movement. Orders on isolated land can stay pending.
- Settlers can share tiles. Stockpiles display the settlement's shared inventory.
- Iron ore can be mined and stored. There are no iron recipes yet.
- Incompatible save versions can't be migrated.

</details>

<details>
<summary><strong>Artwork and third-party licences</strong></summary>

The game draws its artwork locally with Canvas and SVG. The [banner](docs/foundryfolk.svg) is original SVG art. Text uses system fonts.

React, React DOM and Scheduler use the MIT licence. See the [runtime notices](public/THIRD-PARTY.txt). Vite, Vitest and React type definitions use MIT. TypeScript and Playwright use Apache-2.0. The [lockfile](package-lock.json) lists resolved dependency versions and licences.

Foundryfolk is available under the [MIT License](LICENSE).

</details>
