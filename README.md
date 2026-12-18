# 2048 Solver

An AI that plays 2048 with expectimax search. Watch it play, see how it rates each of the four moves, or take over with the arrow keys at any point.

**Try it:** https://himeshahuja.github.io/2048-solver/

## How it plays

Before each move the solver builds a game tree a few moves deep:

- At **its own turns** it tries all four moves and keeps the best.
- At **the game's turns** it considers every empty cell receiving a 2 (90%) or a 4 (10%) and takes the probability-weighted average.

Branches less likely than 1 in 10,000 are cut off early, and boards it has already scored are looked up instead of searched again. The look-ahead grows as the board fills up, from 2 moves on an open board to 5 late in a game.

## How it scores a board

The board is packed into four 16-bit rows, one 4-bit exponent per cell. Every one of the 65,536 possible rows is slid and scored once when the page loads, so a move is four table lookups and scoring a board is eight (four rows, four columns). Each row earns points for empty cells and for neighbours that can merge, and loses points when its tiles don't rise or fall steadily. That pushes the big tiles into a corner with the next biggest lined up beside them.

In testing it reached 8192 in most games, at about 25 ms a move.

## Development

```sh
npm install
npm run dev     # local dev server
npm test        # engine and solver tests
npm run build   # production build in dist/
```

- `src/game/engine.ts`: the packed board, move tables and heuristic
- `src/game/solver.ts`: expectimax search
- `src/game/tiles.ts`: the board as tiles with ids, for animation
- `src/game/worker.ts`: runs the search off the main thread
- `src/components/`: the board and the side panel

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages.
