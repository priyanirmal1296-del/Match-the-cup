import { useEffect, useState } from 'react';
import { isBackendConfigured } from '../lib/api';
import { getSocket } from '../lib/socket';

export function useRealtimeMatch(roomCode, userId) {
  const [room, setRoom] = useState(null);
  const [roomPlayers, setRoomPlayers] = useState([]);
  const [match, setMatch] = useState(null);
  const [currentRound, setCurrentRound] = useState(null);
  const [guesses, setGuesses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isBackendConfigured || !roomCode || !userId) {
      setLoading(false);
      return undefined;
    }

    const socket = getSocket();
    const onMatchState = (payload) => {
      setRoom(payload.room);
      setRoomPlayers(payload.roomPlayers || []);
      setMatch(payload.match);
      setCurrentRound(payload.currentRound);
      setGuesses(payload.guesses || []);
      setLoading(false);
    };

    socket?.on('match_state', onMatchState);
    socket?.emit('sync_match', { code: roomCode });

    return () => {
      socket?.off('match_state', onMatchState);
    };
  }, [roomCode, userId]);

  return {
    room,
    roomPlayers,
    match,
    currentRound,
    guesses,
    loading,
  };
}
