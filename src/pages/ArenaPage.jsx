import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Timer,
  Sparkles,
  CheckCircle2,
  Zap,
  Swords,
  Eye,
  Shuffle,
  Loader2,
} from 'lucide-react';
import Cup3D from '../components/Cup3D';
import PlayerCard from '../components/PlayerCard';
import { AVATARS } from '../data/previewData';
import { useAuth } from '../context/AuthContext';
import { useRealtimeMatch } from '../hooks/useRealtimeMatch';
import { getSocket } from '../lib/socket';
import {
  TOTAL_ROUNDS,
  ROUND_TIMER_SECONDS,
  getRoundConfig,
  generateShuffleSequence,
  evaluateRoundResults,
  getTiedTopPlayerIds,
} from '../utils/gameEngine';

function createLocalPlayers(playerName, selectedAvatar) {
  return [
    {
      id: 'p1',
      name: playerName || 'You',
      avatar: selectedAvatar || AVATARS[1],
      score: 0,
      isConnected: true,
      isHost: true,
      selectedCup: null,
      isFirstCorrect: false,
      lastPointsEarned: 0,
      correctGuesses: 0,
      totalRounds: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalResponseMs: 0,
      avgResponseMs: 0,
      streak: 0,
    },
    {
      id: 'bot1',
      name: 'NovaBlaze',
      avatar: AVATARS[0],
      score: 0,
      isConnected: true,
      isHost: false,
      selectedCup: null,
      isFirstCorrect: false,
      lastPointsEarned: 0,
      correctGuesses: 0,
      totalRounds: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalResponseMs: 0,
      avgResponseMs: 0,
      streak: 0,
    },
    {
      id: 'bot2',
      name: 'VoltDragon',
      avatar: AVATARS[2],
      score: 0,
      isConnected: true,
      isHost: false,
      selectedCup: null,
      isFirstCorrect: false,
      lastPointsEarned: 0,
      correctGuesses: 0,
      totalRounds: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalResponseMs: 0,
      avgResponseMs: 0,
      streak: 0,
    },
    {
      id: 'bot3',
      name: 'StarDash',
      avatar: AVATARS[3],
      score: 0,
      isConnected: true,
      isHost: false,
      selectedCup: null,
      isFirstCorrect: false,
      lastPointsEarned: 0,
      correctGuesses: 0,
      totalRounds: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalResponseMs: 0,
      avgResponseMs: 0,
      streak: 0,
    },
  ];
}

export default function ArenaPage({ playerName, selectedAvatar }) {
  const { roomCode = 'ARENA4' } = useParams();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();

  const isOnline = isConfigured && Boolean(user) && roomCode !== 'LOCAL1';

  const {
    roomPlayers,
    match,
    currentRound,
    guesses,
    loading: onlineLoading,
  } = useRealtimeMatch(isOnline ? roomCode : null, user?.id);

  // Shared animation & UI state
  const [phase, setPhase] = useState('show_ball'); // show_ball | cover | shuffling | guessing | reveal
  const [cupOrder, setCupOrder] = useState([0, 1, 2]);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIMER_SECONDS);
  const [submitting, setSubmitting] = useState(false);

  // Local-only state (used when !isOnline)
  const [localPlayers, setLocalPlayers] = useState(() =>
    createLocalPlayers(playerName, selectedAvatar)
  );
  const [localRound, setLocalRound] = useState(1);
  const [localTiebreaker, setLocalTiebreaker] = useState(false);
  const [localBallCup, setLocalBallCup] = useState(1);
  const [localSubmissions, setLocalSubmissions] = useState([]);
  const [localFirstName, setLocalFirstName] = useState(null);

  const guessStartRef = useRef(0);
  const localPlayersRef = useRef(localPlayers);
  localPlayersRef.current = localPlayers;
  const localSubmissionsRef = useRef(localSubmissions);
  localSubmissionsRef.current = localSubmissions;
  const advancedRoundIdRef = useRef(null);

  // =========================================================
  // ONLINE SERVER-AUTHORITATIVE ROUND ANIMATION & TIMER
  // =========================================================
  useEffect(() => {
    if (!isOnline || !currentRound) return undefined;

    if (currentRound.status === 'revealed') {
      // Apply final cup arrangement if reconnecting mid-reveal
      const order = Array.from({ length: currentRound.cup_count }, (_, i) => i);
      for (const [a, b] of currentRound.shuffle_sequence || []) {
        const tmp = order[a];
        order[a] = order[b];
        order[b] = tmp;
      }
      setCupOrder(order);
      setPhase('reveal');
      return undefined;
    }

    const { swapIntervalMs } = getRoundConfig(
      currentRound.round_number,
      currentRound.is_tiebreaker
    );
    const initialOrder = Array.from(
      { length: currentRound.cup_count },
      (_, i) => i
    );
    const swaps = currentRound.shuffle_sequence || [];

    const nowMs = Date.now();
    const guessStartMs = new Date(currentRound.guessing_starts_at).getTime();

    // If reconnecting after shuffle already finished
    if (nowMs >= guessStartMs) {
      const order = [...initialOrder];
      for (const [a, b] of swaps) {
        const tmp = order[a];
        order[a] = order[b];
        order[b] = tmp;
      }
      setCupOrder(order);
      setPhase('guessing');
      return undefined;
    }

    setCupOrder(initialOrder);
    setPhase('show_ball');
    const timers = [];

    timers.push(setTimeout(() => setPhase('cover'), 1300));
    timers.push(setTimeout(() => setPhase('shuffling'), 1750));

    swaps.forEach(([a, b], idx) => {
      timers.push(
        setTimeout(() => {
          setCupOrder((prev) => {
            const next = [...prev];
            const temp = next[a];
            next[a] = next[b];
            next[b] = temp;
            return next;
          });
        }, 1850 + idx * swapIntervalMs)
      );
    });

    const shuffleEndMs = 1850 + swaps.length * swapIntervalMs + 250;
    timers.push(
      setTimeout(() => {
        setPhase('guessing');
      }, shuffleEndMs)
    );

    return () => timers.forEach(clearTimeout);
  }, [isOnline, currentRound?.id, currentRound?.status]);

  // Online countdown synced to server guessing_ends_at
  useEffect(() => {
    if (!isOnline || !currentRound || phase !== 'guessing') return undefined;

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(currentRound.guessing_ends_at).getTime() - Date.now()) / 1000
        )
      );
      setTimeLeft(remaining);
    };

    tick();
    const interval = setInterval(tick, 400);
    return () => clearInterval(interval);
  }, [isOnline, phase, currentRound]);

  // Online: navigate to results when match finishes
  useEffect(() => {
    if (isOnline && match?.status === 'finished') {
      navigate(`/results/${roomCode}`, {
        state: { matchId: match.id, roomCode },
      });
    }
  }, [isOnline, match?.status, match?.id, navigate, roomCode]);

  // =========================================================
  // LOCAL PRACTICE MODE LOOP (when !isOnline)
  // =========================================================
  useEffect(() => {
    if (isOnline) return undefined;

    const { cupCount, swapCount, swapIntervalMs } = getRoundConfig(
      localRound,
      localTiebreaker
    );
    const initialOrder = Array.from({ length: cupCount }, (_, i) => i);
    const chosenBallCup = Math.floor(Math.random() * cupCount);
    const swaps = generateShuffleSequence(cupCount, swapCount);

    setCupOrder(initialOrder);
    setLocalBallCup(chosenBallCup);
    setLocalSubmissions([]);
    setLocalFirstName(null);
    setTimeLeft(ROUND_TIMER_SECONDS);
    setPhase('show_ball');
    setLocalPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        selectedCup: null,
        isFirstCorrect: false,
        lastPointsEarned: 0,
      }))
    );

    const timers = [];
    timers.push(setTimeout(() => setPhase('cover'), 1300));
    timers.push(setTimeout(() => setPhase('shuffling'), 1750));

    swaps.forEach(([a, b], idx) => {
      timers.push(
        setTimeout(() => {
          setCupOrder((prev) => {
            const next = [...prev];
            const temp = next[a];
            next[a] = next[b];
            next[b] = temp;
            return next;
          });
        }, 1850 + idx * swapIntervalMs)
      );
    });

    const shuffleEndMs = 1850 + swaps.length * swapIntervalMs + 250;
    timers.push(
      setTimeout(() => {
        guessStartRef.current = performance.now();
        setPhase('guessing');
      }, shuffleEndMs)
    );

    return () => timers.forEach(clearTimeout);
  }, [isOnline, localRound, localTiebreaker]);

  useEffect(() => {
    if (isOnline || phase !== 'guessing') return undefined;

    const { cupCount } = getRoundConfig(localRound, localTiebreaker);
    const countdown = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const botTimers = ['bot1', 'bot2', 'bot3'].map((botId, idx) => {
      const delay = 1400 + idx * 900 + Math.floor(Math.random() * 1400);
      return setTimeout(() => {
        const knowsAnswer = Math.random() < 0.65;
        const pickedCupId = knowsAnswer
          ? localBallCup
          : Math.floor(Math.random() * cupCount);

        setLocalSubmissions((prev) => {
          if (prev.some((s) => s.playerId === botId)) return prev;
          return [...prev, { playerId: botId, cupId: pickedCupId, responseMs: delay }];
        });

        setLocalPlayers((prev) =>
          prev.map((p) =>
            p.id === botId ? { ...p, selectedCup: pickedCupId } : p
          )
        );
      }, delay);
    });

    return () => {
      clearInterval(countdown);
      botTimers.forEach(clearTimeout);
    };
  }, [isOnline, phase, localRound, localTiebreaker, localBallCup]);

  useEffect(() => {
    if (isOnline || phase !== 'guessing') return;
    if (localSubmissions.length >= 4 || timeLeft === 0) {
      const { updatedPlayers, firstCorrectPlayerId } = evaluateRoundResults(
        localPlayersRef.current,
        localSubmissionsRef.current,
        localBallCup
      );
      setLocalPlayers(updatedPlayers);
      const fastest = updatedPlayers.find((p) => p.id === firstCorrectPlayerId);
      setLocalFirstName(fastest ? fastest.name : null);
      setPhase('reveal');
    }
  }, [isOnline, phase, localSubmissions.length, timeLeft, localBallCup]);

  useEffect(() => {
    if (isOnline || phase !== 'reveal') return undefined;

    const nextTimer = setTimeout(() => {
      const latestPlayers = localPlayersRef.current;
      if (!localTiebreaker && localRound < TOTAL_ROUNDS) {
        setLocalRound((r) => r + 1);
      } else {
        const tiedIds = getTiedTopPlayerIds(latestPlayers);
        if (tiedIds.length > 1) {
          setLocalTiebreaker(true);
          setLocalRound((r) => r + 1);
        } else {
          navigate(`/results/${roomCode}`, {
            state: { players: latestPlayers, roomCode },
          });
        }
      }
    }, 2800);

    return () => clearTimeout(nextTimer);
  }, [isOnline, phase, localRound, localTiebreaker, navigate, roomCode]);

  // =========================================================
  // HANDLERS & DERIVED VIEW DATA
  // =========================================================
  const handleCupSelect = async (cupId) => {
    if (phase !== 'guessing' || submitting) return;

    if (isOnline) {
      if (!currentRound) return;
      if (guesses.some((g) => g.round_id === currentRound.id && g.player_id === user.id)) {
        return;
      }
      setSubmitting(true);
      try {
        const socket = getSocket();
        await new Promise((resolve) => {
          socket?.emit(
            'submit_guess',
            { code: roomCode, roundId: currentRound.id, selectedCup: cupId },
            () => resolve()
          );
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (localSubmissions.some((s) => s.playerId === 'p1')) return;
    const responseMs = Math.max(
      150,
      Math.round(performance.now() - guessStartRef.current)
    );
    setLocalSubmissions((prev) => [...prev, { playerId: 'p1', cupId, responseMs }]);
    setLocalPlayers((prev) =>
      prev.map((p) => (p.id === 'p1' ? { ...p, selectedCup: cupId } : p))
    );
  };

  if (isOnline && (onlineLoading || !currentRound)) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-cyan-300" />
        <p className="mt-4 font-display text-xl font-bold text-white">
          Syncing 4-Player Arena...
        </p>
      </div>
    );
  }

  // Unified player cards data
  const roundGuesses = isOnline
    ? guesses.filter((g) => g.round_id === currentRound?.id)
    : [];

  const displayPlayers = isOnline
    ? roomPlayers.map((rp) => {
        const avatar =
          AVATARS.find((a) => a.id === rp.profiles?.avatar_id) || AVATARS[1];
        const totalScore = guesses
          .filter((g) => g.player_id === rp.player_id)
          .reduce((sum, g) => sum + (g.points_awarded || 0), 0);
        const currentGuess = roundGuesses.find(
          (g) => g.player_id === rp.player_id
        );
        return {
          id: rp.player_id,
          name: rp.profiles?.display_name || 'Racer',
          avatar,
          score: totalScore,
          isConnected: rp.is_connected,
          isHost: false,
          selectedCup:
            currentGuess !== undefined
              ? cupOrder.indexOf(currentGuess.selected_cup)
              : null,
          isFirstCorrect: Boolean(currentGuess?.is_first_correct),
          lastPointsEarned: currentGuess?.points_awarded || 0,
        };
      })
    : localPlayers.map((p) => ({
        ...p,
        selectedCup:
          p.selectedCup !== null ? cupOrder.indexOf(p.selectedCup) : null,
      }));

  const myUserId = isOnline ? user?.id : 'p1';
  const myGuess = isOnline
    ? roundGuesses.find((g) => g.player_id === user?.id)
    : localSubmissions.find((s) => s.playerId === 'p1');
  const myCupId = isOnline ? myGuess?.selected_cup : myGuess?.cupId;
  const mySlotIndex = myCupId !== undefined ? cupOrder.indexOf(myCupId) : null;

  const activeRoundNumber = isOnline
    ? currentRound.round_number
    : localRound;
  const activeTiebreaker = isOnline
    ? currentRound.is_tiebreaker
    : localTiebreaker;
  const revealBallCupId = isOnline
    ? phase === 'show_ball'
      ? currentRound.initial_ball_cup
      : currentRound.revealed_ball_cup
    : localBallCup;

  const myPointsEarned =
    displayPlayers.find((p) => p.id === myUserId)?.lastPointsEarned || 0;
  const fastestName = isOnline
    ? displayPlayers.find((p) => p.isFirstCorrect)?.name || null
    : localFirstName;

  const phaseBadge = () => {
    switch (phase) {
      case 'show_ball':
        return { icon: Eye, text: 'Watch the Golden Ball!', color: 'text-amber-300 bg-amber-400/15 border-amber-400/35' };
      case 'cover':
        return { icon: Sparkles, text: 'Get Ready...', color: 'text-purple-200 bg-purple-500/20 border-purple-400/35' };
      case 'shuffling':
        return { icon: Shuffle, text: 'Shuffling Cups — Keep Your Eyes Peeled!', color: 'text-pink-300 bg-pink-500/20 border-pink-400/35' };
      case 'guessing':
        return {
          icon: Zap,
          text: myGuess
            ? `Locked In Cup #${mySlotIndex + 1} — Waiting for others...`
            : 'Pick the Cup Hiding the Ball!',
          color: 'text-cyan-300 bg-cyan-500/20 border-cyan-400/35',
        };
      case 'reveal':
        return { icon: Sparkles, text: 'Ball Revealed!', color: 'text-emerald-300 bg-emerald-500/20 border-emerald-400/35' };
      default:
        return { icon: Sparkles, text: '', color: '' };
    }
  };

  const badge = phaseBadge();
  const BadgeIcon = badge.icon;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      {/* Top Match HUD */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl glass-panel px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-purple-500/25 px-3 py-1.5 font-display text-sm font-bold text-purple-200 border border-purple-400/30">
            Room {roomCode}
          </span>
          {activeTiebreaker ? (
            <div className="flex items-center gap-2 text-rose-300 font-display text-lg font-bold">
              <Swords className="h-5 w-5" />
              SUDDEN-DEATH TIEBREAKER!
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              <span className="font-display text-lg font-bold text-white">
                Round {activeRoundNumber} <span className="text-slate-400">/ {TOTAL_ROUNDS}</span>
              </span>
            </div>
          )}
        </div>

        {/* 20s Animated Countdown Timer */}
        <motion.div
          animate={
            phase === 'guessing' && timeLeft <= 5
              ? { scale: [1, 1.07, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.6, repeat: phase === 'guessing' && timeLeft <= 5 ? Infinity : 0 }}
          className={`flex items-center gap-3 rounded-xl border px-4 py-2 ${
            phase === 'guessing' && timeLeft <= 5
              ? 'border-rose-400/70 bg-rose-950/60 text-rose-300'
              : 'border-cyan-400/40 bg-slate-950/70 text-cyan-300'
          }`}
        >
          <Timer className="h-5 w-5" />
          <span className="font-mono-num text-2xl font-bold neon-text-cyan">
            {String(timeLeft).padStart(2, '0')}s
          </span>
        </motion.div>
      </div>

      {/* 4 Player Cards */}
      <div className="mb-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {displayPlayers.map((player) => (
          <PlayerCard
            key={player.id}
            player={player}
            mode="arena"
            isCurrentUser={player.id === myUserId}
          />
        ))}
      </div>

      {/* Main Cup Stage */}
      <div className="relative rounded-3xl glass-panel-bright px-4 py-8 sm:px-8 sm:py-10 text-center">
        <div
          className={`mb-2 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider border ${badge.color}`}
        >
          <BadgeIcon className="h-3.5 w-3.5" />
          {badge.text}
        </div>

        <div className="my-8 flex flex-wrap items-end justify-center gap-4 sm:gap-8 min-h-[165px]">
          {cupOrder.map((cupId, slotIndex) => {
            const isBallCup =
              revealBallCupId !== null &&
              revealBallCupId !== undefined &&
              cupId === revealBallCupId;
            const isLifted =
              (phase === 'show_ball' && isBallCup) || phase === 'reveal';
            const isSelected = myCupId === cupId;
            const isCorrect = phase === 'reveal' && isBallCup;
            const isWrong = phase === 'reveal' && isSelected && !isBallCup;

            return (
              <Cup3D
                key={cupId}
                index={cupId}
                label={slotIndex + 1}
                isLifted={isLifted}
                hasBall={isBallCup}
                isSelected={isSelected}
                isCorrect={isCorrect}
                isWrong={isWrong}
                disabled={phase !== 'guessing' || Boolean(myGuess) || submitting}
                onClick={() => handleCupSelect(cupId)}
                size={cupOrder.length === 5 ? 'md' : 'lg'}
              />
            );
          })}
        </div>

        <div className="mx-auto mb-4 h-3 w-4/5 rounded-full bg-gradient-to-r from-cyan-500/40 via-purple-500/60 to-pink-500/40 blur-[1px]" />

        {myGuess && phase === 'guessing' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-4 py-2 text-sm font-bold text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirmed Cup #{mySlotIndex + 1}
          </motion.div>
        )}

        <AnimatePresence>
          {phase === 'reveal' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-4 max-w-xl rounded-2xl glass-panel p-4 border border-emerald-400/40"
            >
              <p className="font-display text-lg font-bold text-white">
                Golden Ball was under Cup #{cupOrder.indexOf(revealBallCupId) + 1}!
              </p>
              <p className="mt-1 text-sm text-slate-300">
                {myPointsEarned > 0 ? (
                  <span className="font-bold text-emerald-300">
                    You earned +{myPointsEarned} points!
                  </span>
                ) : (
                  <span className="text-rose-300">No points this round — stay sharp!</span>
                )}
                {fastestName && (
                  <span className="ml-2 text-amber-300 font-semibold">
                    • ⚡ Fastest: {fastestName} (+5 bonus)
                  </span>
                )}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
