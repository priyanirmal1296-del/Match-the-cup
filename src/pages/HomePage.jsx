import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play,
  PlusCircle,
  LogIn,
  Trophy,
  HelpCircle,
  Users,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Gamepad2,
} from 'lucide-react';
import Cup3D from '../components/Cup3D';
import { AVATARS } from '../data/previewData';
import { useAuth } from '../context/AuthContext';
import {
  createRoom,
  joinRoomByCode,
  playOnlineQuickMatch,
} from '../services/roomService';

export default function HomePage({
  playerName,
  setPlayerName,
  selectedAvatar,
  setSelectedAvatar,
  onOpenAuth,
}) {
  const navigate = useNavigate();
  const { user, profile, isConfigured, updateProfile } = useAuth();

  const [joinCode, setJoinCode] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [liftedCup, setLiftedCup] = useState(1);

  useEffect(() => {
    if (profile) {
      setPlayerName(profile.display_name || 'Racer');
      const av = AVATARS.find((a) => a.id === profile.avatar_id);
      if (av) setSelectedAvatar(av);
    }
  }, [profile, setPlayerName, setSelectedAvatar]);

  const ensureSignedIn = () => {
    if (!isConfigured) {
      setActionError(
        'Supabase .env is not configured yet. Starting local practice mode instead.'
      );
      return false;
    }
    if (!user) {
      onOpenAuth();
      return false;
    }
    return true;
  };

  const syncProfileIfNeeded = async () => {
    if (user && profile) {
      if (
        profile.display_name !== playerName ||
        profile.avatar_id !== selectedAvatar.id
      ) {
        await updateProfile(playerName || 'Racer', selectedAvatar.id);
      }
    }
  };

  const handleCreateRoom = async () => {
    setActionError('');
    if (!isConfigured) {
      navigate('/arena/LOCAL1');
      return;
    }
    if (!ensureSignedIn()) return;

    setBusy(true);
    try {
      await syncProfileIfNeeded();
      const room = await createRoom(user.id);
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setActionError(err.message || 'Could not create room.');
    } finally {
      setBusy(false);
    }
  };

  const handlePlayOnline = async () => {
    setActionError('');
    if (!isConfigured) {
      navigate('/arena/LOCAL1');
      return;
    }
    if (!ensureSignedIn()) return;

    setBusy(true);
    try {
      await syncProfileIfNeeded();
      const room = await playOnlineQuickMatch(user.id);
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setActionError(err.message || 'Could not find or create an online room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setActionError('');
    const clean = joinCode.trim().toUpperCase();
    if (clean.length !== 6) {
      setActionError('Enter a valid 6-character room code.');
      return;
    }
    if (!isConfigured) {
      navigate(`/lobby/${clean}`);
      return;
    }
    if (!ensureSignedIn()) return;

    setBusy(true);
    try {
      await syncProfileIfNeeded();
      const room = await joinRoomByCode(clean, user.id);
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setActionError(err.message || 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {!isConfigured && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
          <span>
            <strong>Local Practice Mode:</strong> Start the MongoDB server and set{' '}
            <code className="rounded bg-black/40 px-1.5 py-0.5">VITE_API_URL</code> in{' '}
            <code className="rounded bg-black/40 px-1.5 py-0.5">.env</code> to enable online 4-player rooms.
          </span>
        </div>
      )}

      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Hero Left */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-cyan-300">
            <Zap className="h-3.5 w-3.5" /> 4-Player Real-Time Speed Cup Race
          </div>

          <h1 className="font-display mt-5 text-4xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
            MATCH THE CUP
            <span className="block bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent neon-text-cyan">
              RACE ARENA
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-base text-slate-300 sm:text-lg">
            Track the golden ball through blazing shuffles, outsmart three rivals across 10 intense rounds, and lock in the fastest pick for the{' '}
            <span className="font-bold text-amber-300">+5 speed bonus</span>!
          </p>

          {/* Player Name & Avatar Quick Setup */}
          <div className="mt-6 rounded-2xl glass-panel p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200">
                  Your Racer Name
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter nickname..."
                  className="w-full rounded-xl border border-purple-400/30 bg-slate-950/60 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-purple-200">
                  Avatar
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {AVATARS.map((av) => {
                    const active = selectedAvatar.id === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av)}
                        title={av.name}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${av.gradient} text-lg transition-transform cursor-pointer ${
                          active
                            ? 'scale-110 ring-2 ring-cyan-300 shadow-lg shadow-cyan-500/40'
                            : 'opacity-70 hover:opacity-100 hover:scale-105'
                        }`}
                      >
                        {av.emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-3.5">
            <button
              type="button"
              disabled={busy}
              onClick={handlePlayOnline}
              className="arcade-btn-primary flex items-center gap-2.5 rounded-2xl px-6 py-3.5 font-display text-lg font-bold text-white cursor-pointer disabled:opacity-60"
            >
              <Play className="h-5 w-5 fill-current" />
              Play Online
            </button>

            <button
              type="button"
              onClick={() => navigate('/arena/LOCAL1')}
              className="arcade-btn-gold flex items-center gap-2.5 rounded-2xl px-6 py-3.5 font-display text-lg font-bold cursor-pointer"
            >
              <Gamepad2 className="h-5 w-5" />
              Play Offline
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleCreateRoom}
              className="arcade-btn-pink flex items-center gap-2.5 rounded-2xl px-6 py-3.5 font-display text-lg font-bold text-white cursor-pointer disabled:opacity-60"
            >
              <PlusCircle className="h-5 w-5" />
              Create Room
            </button>

            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="flex items-center gap-2 rounded-2xl glass-panel px-5 py-3.5 font-semibold text-amber-300 transition hover:border-amber-400/50 hover:bg-white/10 cursor-pointer"
            >
              <Trophy className="h-5 w-5" />
              Leaderboard
            </button>

            <button
              type="button"
              onClick={() => navigate('/how-to-play')}
              className="flex items-center gap-2 rounded-2xl glass-panel px-5 py-3.5 font-semibold text-cyan-200 transition hover:border-cyan-400/50 hover:bg-white/10 cursor-pointer"
            >
              <HelpCircle className="h-5 w-5" />
              How to Play
            </button>
          </div>

          {/* Join Room by Code */}
          <form onSubmit={handleJoinRoom} className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-xs">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ENTER 6-CHAR CODE"
                className="font-mono-num w-full rounded-xl border border-purple-400/35 bg-slate-950/70 px-4 py-3 text-sm font-bold tracking-[0.2em] text-cyan-300 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="arcade-btn-gold flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-base font-bold cursor-pointer disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              Join Room
            </button>
          </form>
          {actionError && (
            <p className="mt-2.5 text-xs font-semibold text-rose-400">{actionError}</p>
          )}
        </motion.div>

        {/* Hero Right: Animated 3D Cups Showcase */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="lg:col-span-5"
        >
          <div className="relative rounded-3xl glass-panel-bright p-6 sm:p-8 text-center">
            <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-purple-200">
              <span>Interactive Preview</span>
              <span className="text-cyan-300">Tap a Cup!</span>
            </div>

            <div className="my-6 flex items-end justify-center gap-4 sm:gap-6">
              {[0, 1, 2].map((cupIdx) => (
                <Cup3D
                  key={cupIdx}
                  index={cupIdx}
                  label={cupIdx + 1}
                  isLifted={liftedCup === cupIdx}
                  hasBall={cupIdx === 1}
                  isSelected={liftedCup === cupIdx}
                  onClick={() => setLiftedCup(cupIdx)}
                  size="lg"
                />
              ))}
            </div>

            <div className="mx-auto h-3 w-11/12 rounded-full bg-gradient-to-r from-cyan-500/40 via-purple-500/60 to-pink-500/40 blur-[1px]" />

            <div className="mt-6 grid grid-cols-3 gap-2.5 text-left">
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <Users className="h-4 w-4 text-cyan-300" />
                <div className="mt-1 text-sm font-bold text-white">4 Players</div>
                <div className="text-[11px] text-slate-400">Live synchronized</div>
              </div>
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <Zap className="h-4 w-4 text-amber-300" />
                <div className="mt-1 text-sm font-bold text-white">10 Rounds</div>
                <div className="text-[11px] text-slate-400">3 → 5 cups</div>
              </div>
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                <div className="mt-1 text-sm font-bold text-white">Fair Play</div>
                <div className="text-[11px] text-slate-400">Server-verified</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
