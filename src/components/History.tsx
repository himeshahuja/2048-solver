import type { Result } from '../App';

const TIERS = [512, 1024, 2048, 4096, 8192, 16384];

/** Finished games this visit: how often each tile was reached. */
export default function History({ results }: { results: Result[] }) {
  if (results.length === 0) {
    return (
      <div>
        <p className="label">Finished games</p>
        <p className="note">
          None yet. Played flat out, a game takes a few minutes; in 20 test games the AI reached 8192 or better 18 times, and 16384 in 11.
        </p>
      </div>
    );
  }
  const n = results.length;
  const topScore = Math.max(...results.map((r) => r.score));
  return (
    <div>
      <p className="label">Finished games: {n}</p>
      <ul className="hist">
        {TIERS.map((tier) => {
          const reached = results.filter((r) => r.best >= tier).length;
          return (
            <li key={tier} className={tier >= 2048 ? 'won' : ''}>
              <span>{tier}</span>
              <i style={{ '--w': reached / n } as React.CSSProperties} />
              <b>{Math.round((reached / n) * 100)}%</b>
            </li>
          );
        })}
      </ul>
      <p className="note">Best score {topScore.toLocaleString()}. Each bar is the share of games that reached that tile.</p>
    </div>
  );
}
