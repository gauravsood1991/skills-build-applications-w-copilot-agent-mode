import { useApiResource } from '../hooks/useApiResource.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const resource = useApiResource<LeaderboardResponse>('/api/leaderboard');
  return (
    <section aria-labelledby="leaderboard-heading">
      <h2 id="leaderboard-heading">Leaderboard</h2>
      {resource.status === 'loading' && <p role="status">Loading leaderboard...</p>}
      {resource.status === 'error' && <p role="alert">Unable to load leaderboard. {resource.message}</p>}
      {resource.status === 'success' && resource.data.leaderboard.length === 0 && <p>No leaderboard scores yet.</p>}
      {resource.status === 'success' && resource.data.leaderboard.length > 0 && (
        <ol className="list-group list-group-numbered">
          {resource.data.leaderboard.map((entry) => (
            <li className="list-group-item" key={entry.teamName}>
              {entry.teamName}: {entry.totalPoints} points (rank {entry.rank})
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
