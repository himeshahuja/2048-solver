import { type Move, MOVE_NAMES } from '../game/engine';
import type { Analysis } from '../game/solver';

const ARROWS = ['↑', '→', '↓', '←'];

interface Props { analysis: Analysis | null; lastMove: Move | null }

/** The expected value of each move, as bars from the worst legal move to the best. */
export default function Thinking({ analysis, lastMove }: Props) {
  const values = analysis?.values ?? [null, null, null, null];
  const legal = values.filter((v): v is number => v !== null);
  const hi = Math.max(...legal);
  const lo = Math.min(...legal);
  const span = hi - lo || 1;

  return (
    <div>
      <p className="label">What it sees in each move</p>
      <ul className="moves">
        {values.map((v, m) => {
          const top = analysis?.best === m;
          const share = v === null ? 0 : legal.length === 1 ? 1 : 0.12 + 0.88 * ((v - lo) / span);
          return (
            <li key={m} className={top ? 'is-top' : v === null ? 'is-off' : ''}>
              <span className="dir"><b>{ARROWS[m]}</b> {MOVE_NAMES[m]}</span>
              <i style={{ '--w': share } as React.CSSProperties} />
              <span className="val">{v === null ? 'no effect' : Math.round(v).toLocaleString()}</span>
            </li>
          );
        })}
      </ul>
      <p className="note">
        {analysis
          ? <>Looked {analysis.depth} {analysis.depth === 1 ? 'move' : 'moves'} ahead through {analysis.nodes.toLocaleString()} positions in {analysis.ms < 1 ? '<1' : Math.round(analysis.ms)} ms.
            {lastMove !== null && <> Last move: {MOVE_NAMES[lastMove].toLowerCase()}.</>}</>
          : 'Thinking…'}
      </p>
    </div>
  );
}
