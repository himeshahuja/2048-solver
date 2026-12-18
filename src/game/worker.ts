import type { Board } from './engine';
import { analyse } from './solver';

export interface Ask { id: number; board: Board; depth: number | 'auto' }

// The search runs here, off the main thread, so tiles keep animating while it thinks.
self.onmessage = (e: MessageEvent<Ask>) => {
  const { id, board, depth } = e.data;
  self.postMessage({ id, ...analyse(board, depth) });
};
