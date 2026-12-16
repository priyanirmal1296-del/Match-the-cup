import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Copy,
  Check,
  Play,
  ArrowLeft,
  Users,
  Link as LinkIcon,
  ShieldCheck,
  UserPlus,
  Loader2,
} from 'lucide-react';
import PlayerCard from '../components/PlayerCard';
import { AVATARS, PREVIEW_PLAYERS } from '../data/previewData';
import { useAuth } from '../context/AuthContext';
import { useRealtimeLobby } from '../hooks/useRealtimeLobby';
import { getSocket } from '../lib/socket';

export default function LobbyPage({ playerName, selectedAvatar, onOpenAuth }) {
  const { roomCode = 'ARENA4' } = useParams();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();

  const {
    room,
    players: livePlayers,
    loading,
    error,
    toggleReady,
    leaveRoom,
  } = useRealtimeLobby(roomCode, user);

  // Fallback local preview state when Supabase .env is not configured
  const [localPlayers, setLocalPlayers] = useState(() =>
    PREVIEW_PLAYERS.map((p, idx) =>
      idx === 0
        ? { ...p, name: playerName || 'You (Host)', avatar: selectedAvatar }
        : p
    )
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');

  // Auto-navigate all 4 players when room transitions to 'playing'
  useEffect(() => {
    if (isConfigured && room?.status === 'playing') {
      navigate(`/arena/${roomCode}`);
    }
  }, [isConfigured, room?.status, roomCode, navigate]);

  const mappedLivePlayers = livePlayers.map((rp) => {
    const avatar =
      AVATARS.find((a) => a.id === rp.profiles?.avatar_id) || AVATARS[1];
    return {
      id: rp.player_id,
      seatIndex: rp.seat_index,
      name: rp.profiles?.display_name || 'Racer',
      avatar,
      isReady: rp.is_ready,
      isConnected: rp.isOnline,
      isHost: room?.host_id === rp.player_id,
    };
  });

  const displayPlayers = isConfigured ? mappedLivePlayers : localPlayers;
  const myPlayer = isConfigured
    ? displayPlayers.find((p) => p.id === user?.id)
    : displayPlayers[0];

  const isHost = isConfigured ? room?.host_id === user?.id : true;
  const allConnectedAndReady =
    displayPlayers.length === 4 &&
    displayPlayers.every((p) => p.isConnected && p.isReady);

  const handleToggleReady = async () => {
    if (isConfigured) {
      await toggleReady();
    } else {
      setLocalPlayers((prev) =>
        prev.map((p, idx) => (idx === 0 ? { ...p, isReady: !p.isReady } : p))
      );
    }
  };

  const handleStartMatch = async () => {
    if (!allConnectedAndReady) return;
    setStartError('');

    if (!isConfigured) {
      navigate(`/arena/${roomCode}`);
      return;
    }

    setStarting(true);
    try {
      const socket = getSocket();
      await new Promise((resolve, reject) => {
        socket.emit('start_match', { code: roomCode }, (resp) => {
          if (resp?.error) reject(new Error(resp.error));
          else resolve(resp);
        });
      });
    } catch (err) {
      setStartError(err.message || 'Could not start match.');
    } finally {
      setStarting(false);
    }
  };

  const handleLeave = async () => {
    if (isConfigured) {
      await leaveRoom();
    }
    navigate('/');
  };

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = `${window.location.origin}/lobby/${roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  if (isConfigured && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 text-center">
        <div className="rounded-3xl glass-panel-bright p-8">
          <h1 className="font-display text-2xl font-bold text-white">
            Join Room {roomCode}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Sign in or continue as a guest to claim your seat in this 4-player match.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="arcade-btn-primary mt-6 rounded-2xl px-6 py-3 font-display text-base font-bold text-white cursor-pointer"
          >
            Sign In / Guest Play
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <button
        type="button"
        onClick={handleLeave}
        className="mb-6 inline-flex items-center gap-2 rounded-xl glass-panel px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Leave Room
      </button>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Room Info & Invite */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5"
        >
          <div className="rounded-3xl glass-panel-bright p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-purple-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-purple-200 border border-purple-400/30">
                4-Player Lobby
              </span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Users className="h-4 w-4" /> {displayPlayers.length} / 4 Joined
              </span>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Room Code
              </p>
              <div className="mt-2 flex items-center justify-center gap-3">
                <span className="font-mono-num rounded-2xl border border-cyan-400/40 bg-slate-950/70 px-6 py-3 text-3xl font-bold tracking-[0.25em] text-cyan-300 neon-text-cyan">
                  {roomCode.toUpperCase()}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={copyRoomCode}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedCode ? 'Copied Code!' : 'Copy Code'}
                </button>

                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="flex items-center gap-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/35 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30 cursor-pointer"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <LinkIcon className="h-3.5 w-3.5" />
                  )}
                  {copiedLink ? 'Invite Link Copied!' : 'Copy Invite Link'}
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={!myPlayer}
                onClick={handleToggleReady}
                className={`w-full rounded-2xl py-3.5 font-display text-base font-bold transition cursor-pointer disabled:opacity-50 ${
                  myPlayer?.isReady
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 hover:bg-emerald-500/30'
                    : 'arcade-btn-pink text-white'
                }`}
              >
                {myPlayer?.isReady
                  ? '✓ You Are Ready (Click to Unready)'
                  : 'Mark Yourself Ready'}
              </button>

              {isHost ? (
                <button
                  type="button"
                  disabled={!allConnectedAndReady || starting}
                  onClick={handleStartMatch}
                  className={`w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-display text-lg font-bold transition ${
                    allConnectedAndReady
                      ? 'arcade-btn-primary text-white cursor-pointer'
                      : 'bg-slate-800/70 text-slate-500 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  {starting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" />
                  )}
                  {starting
                    ? 'Starting Match...'
                    : allConnectedAndReady
                    ? 'Start 4-Player Match'
                    : `Waiting for 4 Ready (${displayPlayers.filter((p) => p.isReady).length}/4)`}
                </button>
              ) : (
                <div className="rounded-2xl border border-purple-400/25 bg-purple-950/40 py-3.5 text-center text-sm font-semibold text-purple-200">
                  {allConnectedAndReady
                    ? 'All 4 ready! Waiting for host to start...'
                    : 'Waiting for all 4 players to be ready...'}
                </div>
              )}

              {!isConfigured && !allConnectedAndReady && (
                <button
                  type="button"
                  onClick={() =>
                    setLocalPlayers((prev) =>
                      prev.map((p) => ({ ...p, isReady: true, isConnected: true }))
                    )
                  }
                  className="w-full rounded-xl border border-amber-400/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  Local Practice: Mark All 4 Ready
                </button>
              )}

              {startError && (
                <p className="text-xs font-semibold text-rose-300">{startError}</p>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              Match starts only when 4 players are connected and ready.
            </div>
          </div>
        </motion.div>

        {/* 4 Player Seats */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-7"
        >
          <div className="rounded-3xl glass-panel p-6">
            <h2 className="font-display text-xl font-bold text-white">
              Racers in Arena
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Share your 6-character code or invite link so 4 players can fill all seats.
            </p>

            {loading ? (
              <div className="mt-10 flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-cyan-300" />
              </div>
            ) : (
              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {[0, 1, 2, 3].map((seatIdx) => {
                  const player = isConfigured
                    ? displayPlayers.find((p) => p.seatIndex === seatIdx)
                    : displayPlayers[seatIdx];

                  if (!player) {
                    return (
                      <div
                        key={`empty-${seatIdx}`}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-purple-400/30 bg-white/[0.02] p-5 text-sm font-semibold text-slate-500"
                      >
                        <UserPlus className="h-4 w-4" />
                        Seat #{seatIdx + 1} — Open
                      </div>
                    );
                  }

                  return (
                    <PlayerCard
                      key={player.id}
                      player={player}
                      mode="lobby"
                      isCurrentUser={
                        isConfigured ? player.id === user?.id : seatIdx === 0
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
