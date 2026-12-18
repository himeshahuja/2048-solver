import { useRef } from 'react';
import type { Move } from '../game/engine';
import type { Tile } from '../game/tiles';

interface Props {
  tiles: Tile[];
  ghosts: Tile[];
  over: boolean;
  fast: boolean;
  onSwipe: (m: Move) => void;
}

function TileView({ t, ghost = false }: { t: Tile; ghost?: boolean }) {
  const rank = Math.min(Math.log2(t.value), 14);
  const cls = ['tile', `tile--r${rank}`, ghost && 'tile--ghost', t.born && `tile--${t.born}`, t.value >= 1024 && 'tile--small']
    .filter(Boolean).join(' ');
  return (
    <div className={cls} style={{ '--row': t.row, '--col': t.col } as React.CSSProperties}>
      <span>{t.value}</span>
    </div>
  );
}

export default function Board({ tiles, ghosts, over, fast, onSwipe }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      className={`board${over ? ' board--over' : ''}${fast ? ' board--fast' : ''}`}
      role="grid"
      aria-label="2048 board"
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) onSwipe(dx > 0 ? 1 : 3);
        else onSwipe(dy > 0 ? 2 : 0);
      }}
    >
      {Array.from({ length: 16 }, (_, i) => <div key={i} className="cell" />)}
      {ghosts.map((t) => <TileView key={`g${t.id}`} t={t} ghost />)}
      {tiles.map((t) => <TileView key={t.id} t={t} />)}
    </div>
  );
}
