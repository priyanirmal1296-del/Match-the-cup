import { apiFetch } from '../lib/api';
import { getSocket } from '../lib/socket';
import { AVATARS } from '../data/previewData';

export async function fetchMatchResults(matchId) {
  if (!matchId) return [];
  const data = await apiFetch(`/api/stats/match/${matchId}`);
  return (data.scores || []).map((row) => ({
    ...row,
    avatar: AVATARS.find((a) => a.id === row.avatar_id) || AVATARS[1],
  }));
}

export async function fetchGlobalLeaderboard() {
  const data = await apiFetch('/api/stats/leaderboard');
  return (data.leaderboard || []).map((row) => ({
    ...row,
    avatar: AVATARS.find((a) => a.id === row.avatar_id) || AVATARS[1],
  }));
}

export async function fetchPlayerMatchHistory() {
  const data = await apiFetch('/api/stats/history');
  return data.history || [];
}

export async function prepareRematch(roomCode) {
  const socket = getSocket();
  if (!socket || !roomCode) return;
  await new Promise((resolve) => {
    socket.emit('prepare_rematch', { code: roomCode }, () => resolve());
  });
}
