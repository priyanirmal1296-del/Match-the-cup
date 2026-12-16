import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Crown, Wifi, WifiOff, Zap } from 'lucide-react';

export default function PlayerCard({
  player,
  mode = 'arena', // 'lobby' | 'arena'
  isCurrentUser = false,
}) {
  const {
    name,
    avatar,
    score = 0,
    isReady = false,
    isConnected = true,
    isHost = false,
    selectedCup = null,
    isFirstCorrect = false,
  } = player;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden rounded-2xl p-3.5 transition-all ${
        isCurrentUser ? 'glass-panel-bright ring-2 ring-cyan-400/60' : 'glass-panel'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Colorful Avatar */}
          <div
            className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${
              avatar?.gradient || 'from-cyan-400 to-blue-600'
            } text-2xl shadow-lg`}
          >
            <span>{avatar?.emoji || '🎮'}</span>
            {isHost && (
              <span
                title="Room Host"
                className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow"
              >
                <Crown className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-semibold text-white">{name}</p>
              {isCurrentUser && (
                <span className="rounded-md bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300 border border-cyan-400/30">
                  You
                </span>
              )}
            </div>

            {/* Connection status */}
            <div className="mt-0.5 flex items-center gap-1.5 text-xs">
              {isConnected ? (
                <span className="flex items-center gap-1 text-emerald-300">
                  <Wifi className="h-3 w-3" />
                  Online
                </span>
              ) : (
                <span className="flex items-center gap-1 text-rose-300">
                  <WifiOff className="h-3 w-3" />
                  Reconnecting
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Lobby Ready State or Arena Score */}
        {mode === 'lobby' ? (
          <div
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
              isReady
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
            }`}
          >
            {isReady ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Ready
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" /> Waiting
              </>
            )}
          </div>
        ) : (
          <div className="text-right">
            <div className="font-mono-num text-xl font-bold text-amber-300 neon-text-gold">
              {score}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              PTS
            </div>
          </div>
        )}
      </div>

      {/* Arena Selection & Speed Bonus Indicator */}
      {mode === 'arena' && (
        <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
          {selectedCup !== null ? (
            <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Picked Cup #{selectedCup + 1}
            </span>
          ) : (
            <span className="text-slate-400">Choosing cup...</span>
          )}

          {isFirstCorrect && (
            <span className="flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-400/40">
              <Zap className="h-3 w-3" /> +5 First!
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
