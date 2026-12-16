# Foundryfolk

Guide Ada, Rowan and Milo from a woodland clearing to a working sawmill.

## Run on Windows or Linux

Use Chrome, npm and Node 22.12 or newer in the 22 series. From this directory, install once with internet access.

    npm ci
    npm run build
    npm run preview -- --host 127.0.0.1 --port 4174 --strictPort

Open http://127.0.0.1:4174/ and keep the local server running. After installation the build and game work without internet. For development use npm run dev. Saves belong to the exact browser profile, protocol, host and port. Use Save before closing, then Continue on the same address. Saving overwrites the single slot.

## First settlement

1. Choose New game. Place a free stockpile in the clearing.
2. Drag Harvest over six nearby trees. Drag Mine over three grey stone deposits to the east.
3. Place two cabins and a sawmill. Orders wait for materials. Inspect an unfinished building to cancel and refund it.
4. Inspect the finished mill and choose Queue 20. If storage fills, add another free stockpile. Once the objective is complete, try building a warehouse.

Click a portrait to centre the camera. Click repeatedly on a shared tile to cycle between building and settlers. Use WASD or middle drag to pan, wheel to zoom, Space to pause or resume, right click or Escape to clear the tool. The top bar includes 1× and 2× speeds.

## Verification

Run npm test for Vitest. Run npm run build followed by npm run e2e with Google Chrome installed. The Playwright config starts a local preview or reuses port 4174. The test uses a fresh browser context and captures screenshots in screenshots/.

On 16 December 2026 the strict production build and 9 unit tests passed on Windows with Node 22.24.0 and 25.2.1. The Chrome playthrough passed with GPU acceleration disabled at 1280×800. It used real UI input, saved during construction, reloaded, continued, filled storage, expanded it, reached 20 planks, completed a warehouse and checked zoom and pan. Browser networking was disabled during play and briefly enabled for local page loading. The test rejects external requests.

## Limits

The target Linux hardware has not been benchmarked. Desktop layout only. One opening seed, one manual save, no migration from incompatible save versions. Water blocks movement. Isolated orders may stay pending. Settlers share walkable tiles and storage totals. Stockpile piles illustrate shared inventory. Iron can be mined and stored but has no recipe in this milestone.

## Assets and licences

All artwork is drawn locally with project Canvas and SVG code. Fonts are system fonts. Runtime React, React DOM and Scheduler are MIT licensed. See public/THIRD-PARTY.txt for notices. Development tools include Vite, Vitest and React type definitions (MIT), TypeScript and Playwright (Apache-2.0). See package-lock.json for resolved versions and dependency licences. No repository licence has been chosen.
