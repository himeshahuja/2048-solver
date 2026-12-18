import { type Board, type Move, cell, withCell } from './engine';

// The board as the page draws it: tiles with ids, so each one can slide from
// where it was to where it lands. The solver only sees the packed Board.

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  /** Set on the turn a tile is created by a merge or a spawn, for its pop. */
  born?: 'merge' | 'spawn';
}

export interface Turn {
  tiles: Tile[];
  /** The pairs that merged, moved onto the cell they merged in, drawn under the new tile while they slide. */
  ghosts: Tile[];
  gained: number;
  moved: boolean;
}

let nextId = 1;
export const newId = () => nextId++;

export function toBoard(tiles: Tile[]): Board {
  let b: Board = [0, 0, 0, 0];
  for (const t of tiles) b = withCell(b, t.row, t.col, Math.log2(t.value));
  return b;
}

export function fromBoard(b: Board): Tile[] {
  const out: Tile[] = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const k = cell(b, row, col);
      if (k) out.push({ id: newId(), value: 1 << k, row, col, born: 'spawn' });
    }
  }
  return out;
}

/**
 * Slides every tile in direction m. Merged pairs both move onto the target
 * cell (so they animate there) and are replaced by one new tile, which is
 * returned in place of them.
 */
export function slide(tiles: Tile[], m: Move): Turn {
  const vertical = m === 0 || m === 2;
  const towardStart = m === 0 || m === 3;
  const lines: Tile[][] = [[], [], [], []];
  for (const t of tiles) lines[vertical ? t.col : t.row].push({ ...t, born: undefined });

  const out: Tile[] = [];
  const ghosts: Tile[] = [];
  let gained = 0;
  let moved = false;
  for (let li = 0; li < 4; li++) {
    const line = lines[li].sort((a, b) => {
      const pa = vertical ? a.row : a.col;
      const pb = vertical ? b.row : b.col;
      return towardStart ? pa - pb : pb - pa;
    });
    let slot = 0;
    for (let i = 0; i < line.length; i++) {
      const pos = towardStart ? slot : 3 - slot;
      const place = (t: Tile) => {
        const row = vertical ? pos : li;
        const col = vertical ? li : pos;
        if (t.row !== row || t.col !== col) moved = true;
        return { ...t, row, col };
      };
      const a = line[i];
      const b = line[i + 1];
      if (b && a.value === b.value) {
        const merged = place({ ...a, id: newId(), value: a.value * 2, born: 'merge' });
        ghosts.push(place(a), place(b));
        moved = true;
        gained += merged.value;
        out.push(merged);
        i++;
      } else {
        out.push(place(a));
      }
      slot++;
    }
  }
  return { tiles: out, ghosts, gained, moved };
}

export function spawnTile(tiles: Tile[], rand: () => number = Math.random): Tile[] {
  const taken = new Set(tiles.map((t) => t.row * 4 + t.col));
  const free = [...Array(16).keys()].filter((i) => !taken.has(i));
  if (free.length === 0) return tiles;
  const i = free[Math.floor(rand() * free.length)];
  const value = rand() < 0.9 ? 2 : 4;
  return [...tiles, { id: newId(), value, row: i >> 2, col: i & 3, born: 'spawn' }];
}
