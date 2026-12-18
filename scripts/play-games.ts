// Plays full games with the app's own solver at Auto depth and prints one JSON line per game.
// npx tsx scripts/play-games.ts 0 20   (games 0 to 19; game g uses seed 1000 + g)
import { canMove, maxRank, move, newBoard, score, spawn, type Board } from '../src/game/engine';
import { analyse } from '../src/game/solver';

function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const [from, to] = process.argv.slice(2).map(Number);
for (let g = from; g < to; g++) {
  const rand = mulberry(1000 + g);
  let b: Board = newBoard(rand), moves = 0, ms = 0;
  while (canMove(b)) {
    const a = analyse(b, 'auto');
    if (a.best == null) break;
    ms += a.ms; moves++;
    b = spawn(move(b, a.best), rand);
  }
  console.log(JSON.stringify({ game: g, best: 1 << maxRank(b), score: score(b), moves, msPerMove: +(ms / moves).toFixed(1) }));
}
