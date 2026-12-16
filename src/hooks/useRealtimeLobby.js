import { useEffect, useState } from 'react';
import { isBackendConfigured } from '../lib/api';
import { getSocket } from '../lib/socket';
import { joinRoomByCode } from '../services/roomService';

export function useRealtimeLobby(roomCode, user) {
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isBackendConfigured || !user || !roomCode) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const socket = getSocket();

    (async () => {
      setLoading(true);
      try {
        await joinRoomByCode(roomCode);
        if (!active) return;
        socket?.emit('join_lobby', { code: roomCode });
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not join room.');
          setLoading(false);
        }
      }
    })();

    const onLobbyUpdated = (payload) => {
      if (!active) return;
      setRoom(payload.room);
      setPlayers(payload.players || []);
      setError('');
      setLoading(false);
    };

    socket?.on('lobby_updated', onLobbyUpdated);

    return () => {
      active = false;
      socket?.off('lobby_updated', onLobbyUpdated);
    };
  }, [roomCode, user]);

  const toggleReady = () => {
    const socket = getSocket();
    socket?.emit('toggle_ready', { code: roomCode });
  };

  const leaveRoom = () => {
    const socket = getSocket();
    socket?.emit('leave_lobby', { code: roomCode });
  };

  return {
    room,
    players: players.map((p) => ({ ...p, isOnline: p.is_connected })),
    loading,
    error,
    toggleReady,
    leaveRoom,
  };
}
