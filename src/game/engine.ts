// A 2048 board packed into four 16-bit rows. Each cell is a 4-bit exponent:
// 0 is empty, 1 is a 2, 2 is a 4, ... 15 is a 32768. Cell 0 of a row is its
// low nibble and sits at the left edge.
//
// Every move is answered by lookup tables built once for all 65,536 rows, so
// the solver can try millions of moves a second.

export type Board = readonly [number, number, number, number];
export type Move = 0 | 1 | 2 | 3;
export const MOVES: readonly Move[] = [0, 1, 2, 3];
export const MOVE_NAMES = ['Up', 'Right', 'Down', 'Left'] as const;

const ROWS = 1 << 16;
const leftRow = new Uint16Array(ROWS);
const rightRow = new Uint16Array(ROWS);
const rowScore = new Float64Array(ROWS);
const rowHeur = new Float64Array(ROWS);

function reverseRow(r: number): number {
  return ((r & 0xf) << 12) | ((r & 0xf0) << 4) | ((r >> 4) & 0xf0) | ((r >> 12) & 0xf);
}

// Heuristic weights for a row seen from the left. These follow the usual
// expectimax recipe: reward empty cells and pairs ready to merge, punish rows
// that are not monotonic and boards that carry a lot of value in small tiles.
export const WEIGHTS = {
  lost: 200000,
  empty: 270,
  merges: 700,
  monoPower: 4,
  mono: 47,
  sumPower: 3.5,
  sum: 11,
};

for (let r = 0; r < ROWS; r++) {
  const line = [r & 0xf, (r >> 4) & 0xf, (r >> 8) & 0xf, (r >> 12) & 0xf];

  // Score: merging two 2^k tiles scores 2^(k+1). A tile of rank k came from
  // (k - 1) merges in the worst case, which is how the game's score counts.
  let score = 0;
  for (const k of line) if (k >= 2) score += (k - 1) * (1 << k);
  rowScore[r] = score;

  // Heuristic.
  let sum = 0, empty = 0, merges = 0, prev = 0, counter = 0;
  for (const k of line) {
    sum += Math.pow(k, WEIGHTS.sumPower);
    if (k === 0) { empty++; continue; }
    if (prev === k) counter++;
    else if (counter > 0) { merges += 1 + counter; counter = 0; }
    prev = k;
  }
  if (counter > 0) merges += 1 + counter;
  let monoLeft = 0, monoRight = 0;
  for (let i = 1; i < 4; i++) {
    const a = Math.pow(line[i - 1], WEIGHTS.monoPower);
    const b = Math.pow(line[i], WEIGHTS.monoPower);
    if (line[i - 1] > line[i]) monoLeft += a - b;
    else monoRight += b - a;
  }
  rowHeur[r] = WEIGHTS.lost + WEIGHTS.empty * empty + WEIGHTS.merges * merges
    - WEIGHTS.mono * Math.min(monoLeft, monoRight) - WEIGHTS.sum * sum;

  // Slide left: drop empties, merge equal neighbours once, pad with empties.
  const tiles = line.filter((k) => k !== 0);
  const out: number[] = [];
  for (let i = 0; i < tiles.length; i++) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1] && tiles[i] < 15) {
      out.push(tiles[i] + 1);
      i++;
    } else out.push(tiles[i]);
  }
  while (out.length < 4) out.push(0);
  leftRow[r] = out[0] | (out[1] << 4) | (out[2] << 8) | (out[3] << 12);
}
for (let r = 0; r < ROWS; r++) rightRow[r] = reverseRow(leftRow[reverseRow(r)]);

export function transpose(b: Board): Board {
  const out = [0, 0, 0, 0];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      out[col] |= ((b[row] >> (col * 4)) & 0xf) << (row * 4);
    }
  }
  return out as unknown as Board;
}

export function move(b: Board, m: Move): Board {
  switch (m) {
    case 3: return [leftRow[b[0]], leftRow[b[1]], leftRow[b[2]], leftRow[b[3]]];
    case 1: return [rightRow[b[0]], rightRow[b[1]], rightRow[b[2]], rightRow[b[3]]];
    case 0: {
      const t = transpose(b);
      return transpose([leftRow[t[0]], leftRow[t[1]], leftRow[t[2]], leftRow[t[3]]]);
    }
    case 2: {
      const t = transpose(b);
      return transpose([rightRow[t[0]], rightRow[t[1]], rightRow[t[2]], rightRow[t[3]]]);
    }
  }
}

export function same(a: Board, b: Board): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

export function cell(b: Board, row: number, col: number): number {
  return (b[row] >> (col * 4)) & 0xf;
}

export function withCell(b: Board, row: number, col: number, k: number): Board {
  const out = [b[0], b[1], b[2], b[3]];
  out[row] = (out[row] & ~(0xf << (col * 4))) | (k << (col * 4));
  return out as unknown as Board;
}

export function emptyCells(b: Board): number[] {
  const out: number[] = [];
  for (let i = 0; i < 16; i++) if (cell(b, i >> 2, i & 3) === 0) out.push(i);
  return out;
}

export function maxRank(b: Board): number {
  let m = 0;
  for (let i = 0; i < 16; i++) m = Math.max(m, cell(b, i >> 2, i & 3));
  return m;
}

export function score(b: Board): number {
  return rowScore[b[0]] + rowScore[b[1]] + rowScore[b[2]] + rowScore[b[3]];
}

export function heuristic(b: Board): number {
  const t = transpose(b);
  return rowHeur[b[0]] + rowHeur[b[1]] + rowHeur[b[2]] + rowHeur[b[3]]
    + rowHeur[t[0]] + rowHeur[t[1]] + rowHeur[t[2]] + rowHeur[t[3]];
}

export function canMove(b: Board): boolean {
  return MOVES.some((m) => !same(move(b, m), b));
}

export function fromGrid(grid: number[][]): Board {
  const rows = grid.map((line) => line.reduce((r, v, col) => r | ((v ? Math.log2(v) : 0) << (col * 4)), 0));
  return rows as unknown as Board;
}

export function toGrid(b: Board): number[][] {
  return [0, 1, 2, 3].map((row) => [0, 1, 2, 3].map((col) => {
    const k = cell(b, row, col);
    return k ? 1 << k : 0;
  }));
}

/** Drops a 2 (90%) or a 4 (10%) on a random empty cell. */
export function spawn(b: Board, rand: () => number = Math.random): Board {
  const empty = emptyCells(b);
  if (empty.length === 0) return b;
  const i = empty[Math.floor(rand() * empty.length)];
  return withCell(b, i >> 2, i & 3, rand() < 0.9 ? 1 : 2);
}

export function newBoard(rand: () => number = Math.random): Board {
  return spawn(spawn([0, 0, 0, 0], rand), rand);
}
