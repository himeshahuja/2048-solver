<p align="center">
  <img src="public/favicon.svg" alt="" width="72">
</p>

<h1 align="center">2048 Solver</h1>

<p align="center">An expectimax AI that plays 2048, showing how it rates each of the four moves.</p>

<p align="center">
  <a href="https://himeshahuja.github.io/2048-solver/"><img src="https://img.shields.io/badge/live_demo-open-CDEB3B?style=flat-square&labelColor=1F3D2B" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/React-1F3D2B?style=flat-square" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-1F3D2B?style=flat-square" alt="TypeScript">
  <img src="https://img.shields.io/badge/Web_Worker-1F3D2B?style=flat-square" alt="Web Worker">
  <img src="https://img.shields.io/badge/tests-8_passing-3A6B4A?style=flat-square" alt="8 tests passing">
</p>

<p align="center">
  <img src="docs/demo.gif" alt="The AI plays a game past the 2048 tile, keeping its biggest tiles stacked in the top-right corner, while the side panel shows the expected value of each move with the chosen one highlighted" width="100%">
</p>

## Usage

- The AI starts playing as soon as the page opens. **Pause the AI** stops it; **One AI move** plays its pick once.
- **Arrow keys, WASD or a swipe** take over at any point. **Let the AI play** hands the board back.
- **Speed** runs from Slow to Flat out. **Look-ahead** fixes the search depth, or leaves it on Auto.
- **What it sees in each move** shows the expected value of every move as a bar. The move it picks is the spark bar with an ink outline; a move that would not change the board reads "no effect".
- **Finished games** charts how often each tile was reached across the games played this visit.
- Tiles go from paper through moss to deep forest as they grow, each with its number on it. From 2048 on, tiles are ink with a cardstock ring.

## Implementation

### How it plays

Before each move the solver builds a game tree a few moves deep:

- At **its own turns** it tries all four moves and keeps the best.
- At **the game's turns** it considers every empty cell receiving a 2 (90%) or a 4 (10%) and takes the probability-weighted average.

Branches less likely than 1 in 10,000 are cut off early, and boards it has already scored are looked up instead of searched again. The look-ahead grows as the board fills up, from 2 moves on an open board to 5 late in a game.

### How it scores a board

The board is packed into four 16-bit rows, one 4-bit exponent per cell. Every one of the 65,536 possible rows is slid and scored once when the page loads, so a move is four table lookups and scoring a board is eight (four rows, four columns). Each row earns points for empty cells and for neighbours that can merge, and loses points when its tiles don't rise or fall steadily. That pushes the big tiles into a corner with the next biggest lined up beside them.

Over 20 full games at Auto depth (seeds 1000 to 1019, played in Node by `scripts/play-games.ts`), it reached:

| Best tile | Games |
| --- | --- |
| 16384 | 11 |
| 8192 | 7 |
| 4096 | 1 |
| 1024 | 1 |

That is 8192 or better in 18 of 20 games, at a median 26 ms a move. A game runs to about 10,000 moves.

## Development

```sh
npm install
npm run dev     # local dev server
npm test        # engine and solver tests
npm run build   # production build in dist/
npx tsx scripts/play-games.ts 0 20   # replay the 20 benchmark games (about 3 min each)
```

| Path | What it does |
| --- | --- |
| `src/game/engine.ts` | The packed board, move tables and heuristic |
| `src/game/solver.ts` | Expectimax search |
| `src/game/tiles.ts` | The board as tiles with ids, for animation |
| `src/game/worker.ts` | Runs the search off the main thread |
| `src/components/` | The board and the side panel |
| `src/design/` | Cardstock & Forest tokens and components (see `DESIGN.md`) |
| `scripts/play-games.ts` | Plays seeded games with the solver and prints the results |
| `tests/` | Engine and solver tests (Vitest) |

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages.
