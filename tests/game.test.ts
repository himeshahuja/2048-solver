import { describe, expect, it } from 'vitest';
import { type Board, MOVES, canMove, fromGrid, move, newBoard, same, spawn, toGrid, transpose } from '../src/game/engine';
import { analyse } from '../src/game/solver';
import { fromBoard, slide, toBoard } from '../src/game/tiles';

// A seeded generator so failures can be replayed.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

describe('engine', () => {
  it('slides and merges each pair once', () => {
    const b = fromGrid([[2, 2, 2, 2], [4, 0, 4, 8], [2, 2, 4, 4], [0, 0, 0, 2]]);
    expect(toGrid(move(b, 3))).toEqual([[4, 4, 0, 0], [8, 8, 0, 0], [4, 8, 0, 0], [2, 0, 0, 0]]);
    expect(toGrid(move(b, 1))).toEqual([[0, 0, 4, 4], [0, 0, 8, 8], [0, 0, 4, 8], [0, 0, 0, 2]]);
  });

  it('moves columns for up and down', () => {
    const b = fromGrid([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 4]]);
    expect(toGrid(move(b, 0))).toEqual([[4, 0, 0, 4], [4, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    expect(toGrid(move(b, 2))).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 4]]);
  });

  it('transposes twice back to the start', () => {
    const b = newBoard(rng(1));
    expect(transpose(transpose(b))).toEqual(b);
  });

  it('knows when the game is over', () => {
    expect(canMove(fromGrid([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]))).toBe(false);
    expect(canMove(fromGrid([[2, 2, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]))).toBe(true);
  });
});

describe('tiles', () => {
  it('agree with the packed engine on random games', () => {
    const rand = rng(7);
    let b: Board = newBoard(rand);
    for (let turn = 0; turn < 300 && canMove(b); turn++) {
      const m = MOVES[Math.floor(rand() * 4)];
      const packed = move(b, m);
      const turned = slide(fromBoard(b), m);
      expect(toBoard(turned.tiles)).toEqual(packed);
      expect(turned.moved).toBe(!same(packed, b));
      b = same(packed, b) ? b : spawn(packed, rand);
    }
  });

  it('scores a merge as the new tile', () => {
    const turn = slide(fromBoard(fromGrid([[2, 2, 4, 4], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])), 3);
    expect(turn.gained).toBe(12);
    expect(turn.ghosts).toHaveLength(4);
  });
});

describe('solver', () => {
  it('never picks a move that does nothing', () => {
    const b = fromGrid([[2, 4, 8, 16], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    const a = analyse(b, 2);
    expect(a.values[0]).toBeNull();
    expect(a.values[3]).toBeNull();
    expect(a.best === 1 || a.best === 2).toBe(true);
  });

  it('reaches 2048 in a seeded game', () => {
    const rand = rng(2048);
    let b = newBoard(rand);
    let best = 0;
    while (canMove(b)) {
      const { best: m } = analyse(b, 3);
      b = spawn(move(b, m!), rand);
      best = Math.max(best, ...toGrid(b).flat());
      if (best >= 2048) break;
    }
    expect(best).toBeGreaterThanOrEqual(2048);
  }, 120000);
});
