import { useApiResource } from '../hooks/useApiResource.js';

type Activity = { type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const resource = useApiResource<ActivityResponse>('/api/activities');
  return (
    <section aria-labelledby="activities-heading">
      <h2 id="activities-heading">Activities</h2>
      {resource.status === 'loading' && <p role="status">Loading activities...</p>}
      {resource.status === 'error' && <p role="alert">Unable to load activities. {resource.message}</p>}
      {resource.status === 'success' && resource.data.activities.length === 0 && <p>No activities yet.</p>}
      {resource.status === 'success' && resource.data.activities.length > 0 && (
        <ul className="list-group">
          {resource.data.activities.map((activity, index) => (
            <li className="list-group-item" key={`${activity.type}-${index}`}>
              {activity.type} - {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
