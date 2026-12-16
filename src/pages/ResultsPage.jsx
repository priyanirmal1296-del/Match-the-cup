import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Trophy,
  RotateCcw,
  Home,
  Target,
  Clock,
  Flame,
  Medal,
  Loader2,
} from 'lucide-react';
import ConfettiBurst from '../components/ConfettiBurst';
import { PREVIEW_PLAYERS } from '../data/previewData';
import { useAuth } from '../context/AuthContext';
import { fetchMatchResults, prepareRematch } from '../services/statsService';

function AnimatedScore({ target }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 900;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(target * progress));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return <>{display}</>;
}

export default function ResultsPage({ playerName, selectedAvatar }) {
  const { roomCode = 'ARENA4' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isConfigured } = useAuth();

  const matchId = location.state?.matchId;
  const [onlinePlayers, setOnlinePlayers] = useState(null);
  const [loading, setLoading] = useState(Boolean(matchId && isConfigured));
  const [rematching, setRematching] = useState(false);

  useEffect(() => {
    if (!matchId || !isConfigured) {
      setLoading(false);
      return;
    }

    fetchMatchResults(matchId)
      .then((rows) => {
        if (rows.length > 0) setOnlinePlayers(rows);
      })
      .finally(() => setLoading(false));
  }, [matchId, isConfigured]);

  const sourcePlayers =
    onlinePlayers ||
    location.state?.players ||
    PREVIEW_PLAYERS.map((p, idx) =>
      idx === 0
        ? { ...p, name: playerName || 'You', avatar: selectedAvatar }
        : p
    );

  const rankedPlayers = [...sourcePlayers].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (a.avgResponseMs || 9999) - (b.avgResponseMs || 9999);
  });

  const handlePlayAgain = async () => {
    if (isConfigured && user && roomCode !== 'LOCAL1') {
      setRematching(true);
      try {
        await prepareRematch(roomCode, user.id);
        navigate(`/lobby/${roomCode}`);
      } finally {
        setRematching(false);
      }
    } else {
      navigate(`/arena/${roomCode}`);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-24">
        <Loader2 className="h-10 w-10 animate-spin text-amber-300" />
        <p className="mt-4 font-display text-lg font-bold text-white">
          Loading Final Podium...
        </p>
      </div>
    );
  }

  // Podium order: 2nd, 1st, 3rd
  const podiumOrder = [rankedPlayers[1], rankedPlayers[0], rankedPlayers[2]].filter(
    Boolean
  );

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <ConfettiBurst count={48} />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-300 border border-amber-400/40">
          <Trophy className="h-4 w-4" /> Match Complete • Room {roomCode}
        </div>
        <h1 className="font-display mt-3 text-4xl font-bold text-white sm:text-5xl neon-text-gold">
          FINAL PODIUM
        </h1>
        <p className="mt-2 text-slate-300">
          Congratulations to{' '}
          <span className="font-bold text-amber-300">{rankedPlayers[0]?.name}</span>{' '}
          for taking 1st place!
        </p>
      </motion.div>

      {/* Animated Winner Podium (Top 3) */}
      <div className="mt-10 grid grid-cols-3 items-end gap-3 sm:gap-6 max-w-3xl mx-auto">
        {podiumOrder.map((player, visualIdx) => {
          const rank = visualIdx === 1 ? 1 : visualIdx === 0 ? 2 : 3;
          const heightClass =
            rank === 1 ? 'h-48 sm:h-56' : rank === 2 ? 'h-36 sm:h-44' : 'h-28 sm:h-36';
          const badgeColor =
            rank === 1
              ? 'from-amber-300 to-orange-500 text-slate-950'
              : rank === 2
              ? 'from-slate-200 to-slate-400 text-slate-950'
              : 'from-amber-600 to-orange-800 text-white';

          return (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 * rank, type: 'spring', stiffness: 220 }}
              className="flex flex-col items-center"
            >
              <div
                className={`mb-2 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${player.avatar.gradient} text-3xl shadow-xl`}
              >
                {player.avatar.emoji}
              </div>
              <p className="truncate max-w-full font-display text-sm sm:text-base font-bold text-white">
                {player.name}
              </p>
              <p className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 mb-2">
                <AnimatedScore target={player.score} /> pts
              </p>

              <div
                className={`w-full ${heightClass} rounded-t-2xl glass-panel-bright flex flex-col items-center justify-start pt-4 border-t-2 ${
                  rank === 1
                    ? 'border-amber-400'
                    : rank === 2
                    ? 'border-slate-300'
                    : 'border-orange-500'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${badgeColor} font-display text-lg font-bold shadow-lg`}
                >
                  {rank}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Full 1st - 4th Standings Table */}
      <div className="mt-10 rounded-3xl glass-panel p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Medal className="h-5 w-5 text-cyan-300" />
          All 4 Player Stats
        </h2>

        <div className="space-y-3">
          {rankedPlayers.map((player, idx) => {
            const total = player.totalRounds || 10;
            const accuracy =
              player.accuracyPct !== undefined
                ? Math.round(player.accuracyPct)
                : Math.round((player.correctGuesses / total) * 100);
            const bestStreak = player.bestStreak ?? player.streak ?? 0;

            return (
              <div
                key={player.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/5 px-4 py-3.5 border border-white/10"
              >
                <div className="flex items-center gap-3 min-w-[180px]">
                  <span className="font-display text-lg font-bold text-cyan-300 w-6">
                    #{idx + 1}
                  </span>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${player.avatar.gradient} text-xl`}
                  >
                    {player.avatar.emoji}
                  </div>
                  <div>
                    <div className="font-bold text-white">{player.name}</div>
                    <div className="text-xs text-slate-400">
                      {player.correctGuesses}/{total} correct guesses
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <Target className="h-4 w-4" />
                    <span className="font-mono-num font-bold">{accuracy}%</span>
                    <span className="text-slate-400">Acc</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-cyan-300">
                    <Clock className="h-4 w-4" />
                    <span className="font-mono-num font-bold">
                      {((player.avgResponseMs || 0) / 1000).toFixed(2)}s
                    </span>
                    <span className="text-slate-400">Avg</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-orange-300">
                    <Flame className="h-4 w-4" />
                    <span className="font-mono-num font-bold">{bestStreak}</span>
                    <span className="text-slate-400">Streak</span>
                  </div>
                  <div className="font-mono-num text-lg font-bold text-amber-300 min-w-[72px] text-right">
                    <AnimatedScore target={player.score} /> pts
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Play Again & Return Home */}
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button
          type="button"
          disabled={rematching}
          onClick={handlePlayAgain}
          className="arcade-btn-primary flex items-center gap-2 rounded-2xl px-7 py-3.5 font-display text-lg font-bold text-white cursor-pointer disabled:opacity-60"
        >
          <RotateCcw className="h-5 w-5" />
          {rematching ? 'Preparing Rematch...' : 'Play Again'}
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 rounded-2xl glass-panel px-7 py-3.5 font-display text-lg font-bold text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          <Home className="h-5 w-5" />
          Return Home
        </button>
      </div>
    </div>
  );
}
