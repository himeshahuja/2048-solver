import { type Board, type Move, MOVES, cell, heuristic, maxRank, move, same, withCell } from './engine';

// Expectimax. The player picks the move with the best expected value; the
// game then drops a 2 (90%) or a 4 (10%) on a random empty cell, and the value
// of that chance node is the probability-weighted average over every outcome.
// Leaves are scored by the row heuristic in engine.ts.
//
// Two things keep the tree small enough to search in the browser:
// - Branches less likely than PRUNE are cut off and scored where they stand.
// - A transposition table remembers boards already scored at the same depth.

const PRUNE = 0.0001;

export interface Analysis {
  best: Move | null;
  /** Expected heuristic value of each move, or null if the move changes nothing. */
  values: (number | null)[];
  depth: number;
  nodes: number;
  ms: number;
}

interface Search {
  maxDepth: number;
  nodes: number;
  cache: Map<number, Map<number, { depth: number; value: number }>>;
}

function key(b: Board): [number, number] {
  return [b[0] * 65536 + b[1], b[2] * 65536 + b[3]];
}

function chance(s: Search, b: Board, depth: number, prob: number): number {
  if (depth >= s.maxDepth || prob < PRUNE) return heuristic(b);

  const [hi, lo] = key(b);
  const inner = s.cache.get(hi);
  const hit = inner?.get(lo);
  if (hit && hit.depth <= depth) return hit.value;

  let empty = 0;
  for (let i = 0; i < 16; i++) if (cell(b, i >> 2, i & 3) === 0) empty++;
  if (empty === 0) return heuristic(b);
  const p = prob / empty;

  let total = 0;
  for (let i = 0; i < 16; i++) {
    const row = i >> 2, col = i & 3;
    if (cell(b, row, col) !== 0) continue;
    total += 0.9 * player(s, withCell(b, row, col, 1), depth, p * 0.9);
    total += 0.1 * player(s, withCell(b, row, col, 2), depth, p * 0.1);
  }
  const value = total / empty;

  if (inner) inner.set(lo, { depth, value });
  else s.cache.set(hi, new Map([[lo, { depth, value }]]));
  return value;
}

function player(s: Search, b: Board, depth: number, prob: number): number {
  let best = 0;
  for (const m of MOVES) {
    const next = move(b, m);
    s.nodes++;
    if (same(next, b)) continue;
    best = Math.max(best, chance(s, next, depth + 1, prob));
  }
  return best;
}

/** How deep to look: deeper once the board holds many different tiles. */
export function autoDepth(b: Board): number {
  const seen = new Set<number>();
  for (let i = 0; i < 16; i++) {
    const k = cell(b, i >> 2, i & 3);
    if (k) seen.add(k);
  }
  return Math.max(2, Math.min(5, seen.size - 3 + (maxRank(b) >= 11 ? 1 : 0)));
}

export function analyse(b: Board, depth: number | 'auto' = 'auto'): Analysis {
  const start = performance.now();
  const s: Search = { maxDepth: depth === 'auto' ? autoDepth(b) : depth, nodes: 0, cache: new Map() };
  const values: (number | null)[] = [null, null, null, null];
  let best: Move | null = null;
  let bestValue = -Infinity;
  for (const m of MOVES) {
    const next = move(b, m);
    if (same(next, b)) continue;
    const v = chance(s, next, 1, 1);
    values[m] = v;
    if (v > bestValue) { bestValue = v; best = m; }
  }
  return { best, values, depth: s.maxDepth, nodes: s.nodes, ms: performance.now() - start };
}
