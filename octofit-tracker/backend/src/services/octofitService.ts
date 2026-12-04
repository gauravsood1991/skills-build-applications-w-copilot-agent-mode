import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type HttpError = Error & { status: number };
type InputRecord = Record<string, unknown>;

function isRecord(input: unknown): input is InputRecord {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function httpError(message: string, status: number): HttpError {
  return Object.assign(new Error(message), { status });
}

function isObjectId(input: unknown): input is string {
  return typeof input === 'string' && /^[a-f\d]{24}$/i.test(input);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError('Activity details are required', 400);
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw httpError('Valid userId and teamId are required', 400);
  }
  if (typeof type !== 'string' || !type.trim()) throw httpError('Activity type is required', 400);
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError('Minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user) throw httpError('User not found', 404);
  if (!team) throw httpError('Team not found', 404);

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || typeof input.name !== 'string' || !input.name.trim()) {
    throw httpError('Team name is required', 400);
  }
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) {
    throw httpError('Team mascot is required', 400);
  }

  const rawMembers = input.members ?? [];
  if (!Array.isArray(rawMembers) || !rawMembers.every(isObjectId)) {
    throw httpError('Team members must be valid user IDs', 400);
  }
  const members = [...new Set(rawMembers)];
  const users = await User.find({ _id: { $in: members } }).select('_id').lean();
  if (users.length !== members.length) throw httpError('One or more team members were not found', 404);

  const team = await Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members,
  });
  if (members.length > 0) {
    await Team.updateMany({ _id: { $ne: team._id }, members: { $in: members } }, { $pull: { members: { $in: members } } });
    await User.updateMany({ _id: { $in: members } }, { $set: { team: team._id } });
  }
  return team;
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function activityFocus(type: string): string {
  const normalized = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking'].includes(normalized)) return 'endurance';
  if (['strength', 'weights', 'weight training'].includes(normalized)) return 'strength';
  if (['yoga', 'stretching', 'mobility'].includes(normalized)) return 'mobility';
  return normalized;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError('User not found', 404);

  const workouts = await Workout.find().lean();
  if (workouts.length === 0) return [];

  const goal = user.fitnessGoal.trim().toLowerCase();
  const goalMatches = workouts.filter((workout) => workout.focus.trim().toLowerCase() === goal);
  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean();
  const recentFocus = recentActivities.length > 0 ? activityFocus(recentActivities[0].type) : undefined;
  const activityMatches = recentFocus
    ? workouts.filter((workout) => workout.focus.trim().toLowerCase() === recentFocus)
    : [];
  const matchedWorkouts = goalMatches.length > 0 ? goalMatches : activityMatches;
  if (matchedWorkouts.length === 0) return [];

  const matchedByGoal = goalMatches.length > 0;
  const reason = matchedByGoal
    ? `Recommended because it matches your ${user.fitnessGoal} goal.`
    : `Recommended based on your recent ${recentActivities[0].type} activity.`;
  return matchedWorkouts.map((workout) => ({ ...workout, reason }));
}

export { User };
