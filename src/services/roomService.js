import { apiFetch } from '../lib/api';

export async function createRoom() {
  const data = await apiFetch('/api/rooms', { method: 'POST' });
  return data.room;
}

export async function joinRoomByCode(rawCode) {
  const data = await apiFetch('/api/rooms/join', {
    method: 'POST',
    body: JSON.stringify({ code: rawCode.trim().toUpperCase() }),
  });
  return data.room;
}

export async function playOnlineQuickMatch() {
  const data = await apiFetch('/api/rooms/quick-match', { method: 'POST' });
  return data.room;
}

export async function fetchRoomWithPlayers(code) {
  return apiFetch(`/api/rooms/${code.trim().toUpperCase()}`);
}
