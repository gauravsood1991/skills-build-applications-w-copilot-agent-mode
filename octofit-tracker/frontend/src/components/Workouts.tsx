import { useApiResource } from '../hooks/useApiResource.js';

type WorkoutSuggestion = { title: string; focus: string; minutes: number; difficulty: string; reason: string };
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };
const suggestionPath = `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`;

export default function Workouts() {
  const resource = useApiResource<WorkoutResponse>(suggestionPath);
  return (
    <section aria-labelledby="workouts-heading">
      <h2 id="workouts-heading">Workout suggestions</h2>
      {resource.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
      {resource.status === 'error' && <p role="alert">Unable to load workout suggestions. {resource.message}</p>}
      {resource.status === 'success' && resource.data.suggestions.length === 0 && <p>No workout suggestions available.</p>}
      {resource.status === 'success' && resource.data.suggestions.length > 0 && (
        <ul className="list-group">
          {resource.data.suggestions.map((suggestion) => (
            <li className="list-group-item" key={suggestion.title}>
              <h3 className="h5">{suggestion.title}</h3>
              <p>{suggestion.focus} - {suggestion.minutes} minutes, {suggestion.difficulty}</p>
              <p>{suggestion.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
