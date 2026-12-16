import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, ArrowLeft, Flame, Target, History, Loader2 } from 'lucide-react';
import { PREVIEW_LEADERBOARD } from '../data/previewData';
import { useAuth } from '../context/AuthContext';
import {
  fetchGlobalLeaderboard,
  fetchPlayerMatchHistory,
} from '../services/statsService';

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();

  const [tab, setTab] = useState('global'); // 'global' | 'history'
  const [leaders, setLeaders] = useState(PREVIEW_LEADERBOARD);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(isConfigured);

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      setLoading(true);
      try {
        const globalRows = await fetchGlobalLeaderboard(20);
        if (active && globalRows.length > 0) {
          setLeaders(globalRows);
        }
        if (user) {
          const histRows = await fetchPlayerMatchHistory(user.id, 10);
          if (active) setHistory(histRows);
        }
      } catch {
        // fallback to preview if unauthenticated or table empty
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isConfigured, user]);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-6 inline-flex items-center gap-2 rounded-xl glass-panel px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl glass-panel-bright p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
              <Trophy className="h-4 w-4" /> Global Rankings
            </div>
            <h1 className="font-display mt-1 text-3xl font-bold text-white">
              Arena Leaderboard
            </h1>
          </div>

          {user && (
            <div className="flex gap-2 rounded-xl bg-slate-950/60 p-1">
              <button
                type="button"
                onClick={() => setTab('global')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  tab === 'global'
                    ? 'bg-cyan-500/25 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                Top Racers
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  tab === 'history'
                    ? 'bg-pink-500/25 text-pink-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <History className="h-3.5 w-3.5" />
                My History
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-300" />
          </div>
        ) : tab === 'global' ? (
          <div className="space-y-3">
            {leaders.map((entry) => (
              <div
                key={entry.id || entry.rank}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/5 px-4 py-3.5 border border-white/10 hover:border-cyan-400/35 transition"
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`font-display flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${
                      entry.rank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : entry.rank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : entry.rank === 3
                        ? 'bg-orange-500 text-white'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    #{entry.rank}
                  </span>

                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${entry.avatar.gradient} text-xl`}
                  >
                    {entry.avatar.emoji}
                  </div>

                  <div>
                    <p className="font-bold text-white">{entry.name}</p>
                    <p className="text-xs text-slate-400">{entry.wins} match wins</p>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs sm:text-sm">
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Target className="h-4 w-4" />
                    <span className="font-mono-num font-bold">{entry.accuracy}%</span>
                  </span>
                  <span className="flex items-center gap-1 text-orange-300">
                    <Flame className="h-4 w-4" />
                    <span className="font-mono-num font-bold">{entry.bestStreak}</span>
                  </span>
                  <span className="font-mono-num text-base font-bold text-amber-300 min-w-[80px] text-right">
                    {entry.totalPoints.toLocaleString()} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-2xl bg-white/5 p-8 text-center text-sm text-slate-400">
            You haven&apos;t completed any online matches yet. Join a 4-player match to record your first score!
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/5 px-4 py-3.5 border border-white/10"
              >
                <div>
                  <span className="font-display font-bold text-white">
                    Placed #{item.placement}
                  </span>
                  <span className="ml-3 text-xs text-slate-400">
                    {item.correct_guesses}/{item.total_rounds} correct •{' '}
                    {Math.round(item.accuracy_pct)}% accuracy
                  </span>
                </div>
                <div className="font-mono-num text-base font-bold text-amber-300">
                  {item.final_score} pts
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
