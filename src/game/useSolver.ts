import { useCallback, useEffect, useRef } from 'react';
import type { Board } from './engine';
import type { Analysis } from './solver';

/** Asks the worker for an analysis; only the newest answer resolves. */
export function useSolver() {
  const worker = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, (a: Analysis) => void>());
  const next = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<Analysis & { id: number }>) => {
      const resolve = pending.current.get(e.data.id);
      pending.current.delete(e.data.id);
      resolve?.(e.data);
    };
    worker.current = w;
    return () => w.terminate();
  }, []);

  return useCallback((board: Board, depth: number | 'auto') => new Promise<Analysis | null>((resolve) => {
    const id = ++next.current;
    // Anything still waiting is stale now.
    for (const [old, r] of pending.current) { r(null as never); pending.current.delete(old); }
    pending.current.set(id, resolve);
    worker.current?.postMessage({ id, board, depth });
  }), []);
}
