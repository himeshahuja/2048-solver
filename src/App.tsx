import { useCallback, useEffect, useRef, useState } from 'react';
import { type Move, canMove } from './game/engine';
import type { Analysis } from './game/solver';
import { type Tile, slide, spawnTile, toBoard } from './game/tiles';
import { useSolver } from './game/useSolver';
import Board from './components/Board';
import Thinking from './components/Thinking';
import History from './components/History';
import { Button, Paper } from './design';

const SPEEDS = [
  { label: 'Slow', ms: 450 },
  { label: 'Normal', ms: 160 },
  { label: 'Fast', ms: 40 },
  { label: 'Flat out', ms: 0 },
];
const DEPTHS: { label: string; value: number | 'auto' }[] = [
  { label: 'Auto', value: 'auto' },
  { label: '1', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4', value: 4 },
];
const KEYS: Record<string, Move> = {
  ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3,
  w: 0, d: 1, s: 2, a: 3,
};

interface Game {
  tiles: Tile[];
  ghosts: Tile[];
  score: number;
  moves: number;
  over: boolean;
}

function freshGame(): Game {
  return { tiles: spawnTile(spawnTile([])), ghosts: [], score: 0, moves: 0, over: false };
}

export interface Result { best: number; score: number; moves: number }

export default function App() {
  const [game, setGame] = useState<Game>(freshGame);
  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [depth, setDepth] = useState<number | 'auto'>('auto');
  const [analysis, setAnalysis] = useState<{ of: Game; a: Analysis } | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const ask = useSolver();
  const gameRef = useRef(game);
  gameRef.current = game;

  const best = Math.max(0, ...game.tiles.map((t) => t.value));

  const play = useCallback((m: Move) => {
    const g = gameRef.current;
    if (g.over) return;
    const turn = slide(g.tiles, m);
    if (!turn.moved) return;
    const tiles = spawnTile(turn.tiles);
    const over = !canMove(toBoard(tiles));
    const next: Game = { tiles, ghosts: turn.ghosts, score: g.score + turn.gained, moves: g.moves + 1, over };
    gameRef.current = next;
    setGame(next);
    setLastMove(m);
    if (over) {
      setResults((r) => [...r, { best: Math.max(...tiles.map((t) => t.value)), score: next.score, moves: next.moves }]);
    }
  }, []);

  const restart = useCallback(() => {
    const g = freshGame();
    gameRef.current = g;
    setGame(g);
    setLastMove(null);
  }, []);

  // Ask the solver about every new position, whether or not it is playing.
  useEffect(() => {
    if (game.over) return;
    let live = true;
    ask(toBoard(game.tiles), depth).then((a) => { if (live && a) setAnalysis({ of: game, a }); });
    return () => { live = false; };
  }, [game, depth, ask]);

  // When the AI is playing, make its move once the analysis for this exact position is in.
  useEffect(() => {
    if (!auto || !analysis || analysis.of !== game || analysis.a.best === null) return;
    const m = analysis.a.best;
    const t = setTimeout(() => play(m), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [auto, analysis, game, speed, play]);

  // After a loss, the AI starts a new game by itself.
  useEffect(() => {
    if (!auto || !game.over) return;
    const t = setTimeout(restart, 2200);
    return () => clearTimeout(t);
  }, [auto, game.over, restart]);

  // Arrow keys or WASD take over from the AI.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m = KEYS[e.key];
      if (m === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('select, input')) return;
      e.preventDefault();
      setAuto(false);
      play(m);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [play]);

  const swipe = useCallback((m: Move) => { setAuto(false); play(m); }, [play]);

  // The bars keep showing the last answer until the next one lands, so they don't flicker.
  const shown = analysis && !game.over ? analysis.a : null;
  const current = analysis?.of === game ? analysis.a : null;

  return (
    <Paper>
      <header className="bar">
        <div>
          <p className="label"><span className="label__mark" />Expectimax search</p>
          <h1>2048 Solver</h1>
          <p className="sub">
            An expectimax search that plays 2048. Before each move it looks a few moves ahead, averages over every tile
            the game could drop next, and picks the move with the best expected board.
          </p>
        </div>
        <a className="code-link" href="https://github.com/himeshahuja/2048-solver" target="_blank" rel="noreferrer">Code</a>
      </header>

      <main className="layout">
        <section className="play" aria-label="Game">
          <div className="scores">
            <div><span>Score</span><b>{game.score.toLocaleString()}</b></div>
            <div><span>Best tile</span><b>{best}</b></div>
            <div><span>Moves</span><b>{game.moves.toLocaleString()}</b></div>
          </div>

          <Board tiles={game.tiles} ghosts={game.ghosts} over={game.over} onSwipe={swipe} fast={SPEEDS[speed].ms < 60 && auto} />

          <div className="controls">
            <Button type="button" variant={auto ? 'secondary' : 'primary'} onClick={() => setAuto((a) => !a)}>
              {auto ? 'Pause the AI' : 'Let the AI play'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={auto || !current || current.best === null}
              onClick={() => current?.best != null && play(current.best)}
            >
              One AI move
            </Button>
            <Button type="button" variant="secondary" onClick={restart}>New game</Button>
          </div>

          <div className="controls">
            <div className="seg" role="radiogroup" aria-label="Speed">
              <span>Speed</span>
              {SPEEDS.map((s, i) => (
                <button key={s.label} type="button" role="radio" aria-checked={speed === i} onClick={() => setSpeed(i)}>{s.label}</button>
              ))}
            </div>
            <div className="seg" role="radiogroup" aria-label="Look-ahead">
              <span>Look-ahead</span>
              {DEPTHS.map((d) => (
                <button key={d.label} type="button" role="radio" aria-checked={depth === d.value} onClick={() => setDepth(d.value)}>{d.label}</button>
              ))}
            </div>
          </div>

          <p className="hint">
            {game.over
              ? auto ? 'No moves left. A new game starts in a moment.' : 'No moves left.'
              : auto
                ? 'Press an arrow key, or swipe, to take over.'
                : 'Your move: arrow keys, WASD or swipe.'}
          </p>
        </section>

        <aside className="panel">
          <Thinking analysis={shown} lastMove={lastMove} />
          <History results={results} />
          <div>
            <p className="label">How it scores a board</p>
            <p className="note">
              Every row and column is scored on its own: points for empty cells and for neighbours that can merge, and
              penalties when tiles don’t rise or fall steadily along it. Big tiles end up stacked in a corner, with the
              next biggest lined up beside them. All 65,536 possible rows are scored once, up front, so each board costs
              eight table lookups.
            </p>
          </div>
        </aside>
      </main>
    </Paper>
  );
}

