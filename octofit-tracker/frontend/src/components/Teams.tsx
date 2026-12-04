import { useApiResource } from '../hooks/useApiResource.js';

type Team = { name: string; mascot?: string; members: Array<string | { _id?: string; name?: string }> };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const resource = useApiResource<TeamResponse>('/api/teams');
  return (
    <section aria-labelledby="teams-heading">
      <h2 id="teams-heading">Teams</h2>
      {resource.status === 'loading' && <p role="status">Loading teams...</p>}
      {resource.status === 'error' && <p role="alert">Unable to load teams. {resource.message}</p>}
      {resource.status === 'success' && resource.data.teams.length === 0 && <p>No teams yet.</p>}
      {resource.status === 'success' && resource.data.teams.length > 0 && (
        <ul className="list-group">
          {resource.data.teams.map((team) => (
            <li className="list-group-item" key={team.name}>
              <h3 className="h5">{team.name}</h3>
              {team.mascot && <p>Mascot: {team.mascot}</p>}
              <p>
                Members: {team.members.map((member) => (
                  typeof member === 'string' ? member : member.name ?? member._id ?? 'Team member'
                )).join(', ') || 'None'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
