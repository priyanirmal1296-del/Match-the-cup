import { verifyToken } from '../middleware/auth.js';
import {
  Guess,
  Match,
  MatchScore,
  Profile,
  Room,
  RoomPlayer,
  Round,
} from '../models/index.js';
import { getSerializedRoom } from '../routes/rooms.js';

const roundTimers = new Map();

function clearRoundTimer(roundId) {
  const existing = roundTimers.get(roundId);
  if (existing) {
    clearTimeout(existing);
    roundTimers.delete(roundId);
  }
}

function getRoundParameters(roundNumber, isTiebreaker) {
  const cupCount = isTiebreaker || roundNumber >= 6 ? 5 : 3;
  const swapCount = isTiebreaker
    ? 10
    : roundNumber <= 3
    ? 6
    : roundNumber <= 5
    ? 8
    : roundNumber <= 8
    ? 9
    : 11;
  const swapIntervalMs = isTiebreaker
    ? 340
    : Math.max(340, 560 - roundNumber * 20);
  return { cupCount, swapCount, swapIntervalMs };
}

function generateRoundData(roundNumber, isTiebreaker) {
  const { cupCount, swapCount, swapIntervalMs } = getRoundParameters(
    roundNumber,
    isTiebreaker
  );
  const initialBallCup = Math.floor(Math.random() * cupCount);
  const shuffleSequence = [];
  let prevPair = '';

  for (let i = 0; i < swapCount; i += 1) {
    let a = Math.floor(Math.random() * cupCount);
    let b = Math.floor(Math.random() * cupCount);
    while (b === a) {
      b = Math.floor(Math.random() * cupCount);
    }
    const pairKey = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (pairKey === prevPair && cupCount > 2) {
      a = (a + 1) % cupCount;
      b = (a + 1) % cupCount;
    }
    prevPair = `${Math.min(a, b)}-${Math.max(a, b)}`;
    shuffleSequence.push([a, b]);
  }

  const now = Date.now();
  const shuffleDurationMs = 1850 + swapCount * swapIntervalMs + 300;
  const guessingStartsAt = new Date(now + shuffleDurationMs);
  const guessingEndsAt = new Date(now + shuffleDurationMs + 20000);

  return {
    cupCount,
    initialBallCup,
    finalBallCup: initialBallCup,
    shuffleSequence,
    guessingStartsAt,
    guessingEndsAt,
  };
}

function serializeRound(r) {
  return {
    id: r._id.toString(),
    match_id: r.matchId.toString(),
    round_number: r.roundNumber,
    is_tiebreaker: r.isTiebreaker,
    cup_count: r.cupCount,
    initial_ball_cup: r.initialBallCup,
    revealed_ball_cup: r.status === 'revealed' ? r.revealedBallCup : null,
    shuffle_sequence: r.shuffleSequence,
    status: r.status,
    guessing_starts_at: r.guessingStartsAt.toISOString(),
    guessing_ends_at: r.guessingEndsAt.toISOString(),
  };
}

function serializeGuess(g) {
  return {
    id: g._id.toString(),
    round_id: g.roundId.toString(),
    match_id: g.matchId.toString(),
    player_id: g.playerId.toString(),
    selected_cup: g.selectedCup,
    response_ms: g.responseMs,
    is_correct: g.isCorrect,
    is_first_correct: g.isFirstCorrect,
    points_awarded: g.pointsAwarded,
  };
}

async function emitMatchState(io, code) {
  const roomData = await getSerializedRoom(code);
  if (!roomData) return;

  const match = await Match.findOne({ roomId: roomData.room.id }).sort({
    startedAt: -1,
  });
  if (!match) return;

  const currentRound = await Round.findOne({
    matchId: match._id,
    roundNumber: match.currentRound,
  });

  const guesses = await Guess.find({ matchId: match._id });

  io.to(`room:${code}`).emit('match_state', {
    room: roomData.room,
    roomPlayers: roomData.players,
    match: {
      id: match._id.toString(),
      room_id: match.roomId.toString(),
      status: match.status,
      current_round: match.currentRound,
      total_rounds: match.totalRounds,
      winner_id: match.winnerId ? match.winnerId.toString() : null,
    },
    currentRound: currentRound ? serializeRound(currentRound) : null,
    guesses: guesses.map(serializeGuess),
  });
}

async function revealAndAdvance(io, code, roundId) {
  clearRoundTimer(roundId);

  const round = await Round.findById(roundId).select('+finalBallCup');
  if (!round || round.status === 'revealed') return;

  const winningCup = round.finalBallCup;
  const guesses = await Guess.find({ roundId: round._id }).sort({
    responseMs: 1,
    createdAt: 1,
  });

  const correctGuesses = guesses.filter((g) => g.selectedCup === winningCup);
  const firstCorrectId =
    correctGuesses.length > 0 ? correctGuesses[0]._id.toString() : null;

  for (const g of guesses) {
    const isCorrect = g.selectedCup === winningCup;
    const isFirst = isCorrect && g._id.toString() === firstCorrectId;
    const points = isCorrect ? 10 + (isFirst ? 5 : 0) : 0;
    g.isCorrect = isCorrect;
    g.isFirstCorrect = isFirst;
    g.pointsAwarded = points;
    await g.save();
  }

  round.status = 'revealed';
  round.revealedBallCup = winningCup;
  round.revealedAt = new Date();
  await round.save();

  await emitMatchState(io, code);

  // Advance to next round or finish match after 2.8s reveal pause
  setTimeout(async () => {
    try {
      await advanceMatch(io, code, round.matchId.toString(), round);
    } catch (err) {
      console.error('advanceMatch error:', err);
    }
  }, 2800);
}

async function advanceMatch(io, code, matchId, previousRound) {
  const match = await Match.findById(matchId);
  if (!match || match.status === 'finished') return;

  const nextRoundNumber = previousRound.roundNumber + 1;
  const existingNext = await Round.findOne({
    matchId: match._id,
    roundNumber: nextRoundNumber,
  });
  if (existingNext) return;

  const roomPlayers = await RoomPlayer.find({ roomId: match.roomId });
  const allGuesses = await Guess.find({ matchId: match._id }).sort({
    createdAt: 1,
  });
  const allRounds = await Round.find({ matchId: match._id }).sort({
    roundNumber: 1,
  });

  const stats = roomPlayers.map((rp) => {
    const pId = rp.playerId.toString();
    const pGuesses = allGuesses.filter((g) => g.playerId.toString() === pId);
    const score = pGuesses.reduce((sum, g) => sum + (g.pointsAwarded || 0), 0);
    const correct = pGuesses.filter((g) => g.isCorrect).length;
    const totalResp = pGuesses.reduce((sum, g) => sum + (g.responseMs || 0), 0);
    const avgResponseMs =
      pGuesses.length > 0 ? Math.round(totalResp / pGuesses.length) : 20000;

    let curStreak = 0;
    let bestStreak = 0;
    for (const r of allRounds) {
      const g = pGuesses.find((x) => x.roundId.toString() === r._id.toString());
      if (g?.isCorrect) {
        curStreak += 1;
        bestStreak = Math.max(bestStreak, curStreak);
      } else {
        curStreak = 0;
      }
    }
    return { playerId: pId, score, correct, avgResponseMs, bestStreak };
  });

  const maxScore = Math.max(...stats.map((s) => s.score));
  const tiedTop = stats.filter((s) => s.score === maxScore);
  const needsTiebreaker =
    previousRound.roundNumber >= 10 && tiedTop.length > 1;

  if (previousRound.roundNumber < 10 || needsTiebreaker) {
    const nextData = generateRoundData(nextRoundNumber, needsTiebreaker);
    const createdRound = await Round.create({
      matchId: match._id,
      roundNumber: nextRoundNumber,
      isTiebreaker: needsTiebreaker,
      cupCount: nextData.cupCount,
      initialBallCup: nextData.initialBallCup,
      finalBallCup: nextData.finalBallCup,
      shuffleSequence: nextData.shuffleSequence,
      status: 'showing',
      guessingStartsAt: nextData.guessingStartsAt,
      guessingEndsAt: nextData.guessingEndsAt,
    });

    match.currentRound = nextRoundNumber;
    match.status = needsTiebreaker ? 'tiebreaker' : 'active';
    await match.save();

    await emitMatchState(io, code);
    scheduleRoundTimeout(io, code, createdRound);
    return;
  }

  // Finalize match
  const sorted = [...stats].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.avgResponseMs - b.avgResponseMs;
  });

  const totalRoundsPlayed = allRounds.length;
  const winnerId = sorted[0]?.playerId || null;

  for (let i = 0; i < sorted.length; i += 1) {
    const s = sorted[i];
    const placement = i + 1;
    const accuracyPct =
      totalRoundsPlayed > 0
        ? Number(((s.correct / totalRoundsPlayed) * 100).toFixed(2))
        : 0;

    await MatchScore.findOneAndUpdate(
      { matchId: match._id, playerId: s.playerId },
      {
        finalScore: s.score,
        correctGuesses: s.correct,
        totalRounds: totalRoundsPlayed,
        accuracyPct,
        avgResponseMs: s.avgResponseMs,
        bestStreak: s.bestStreak,
        placement,
      },
      { upsert: true }
    );

    const prof = await Profile.findById(s.playerId);
    if (prof) {
      prof.totalPoints += s.score;
      prof.totalWins += placement === 1 ? 1 : 0;
      prof.matchesPlayed += 1;
      prof.totalCorrect += s.correct;
      prof.totalGuesses += totalRoundsPlayed;
      prof.bestStreak = Math.max(prof.bestStreak, s.bestStreak);
      await prof.save();
    }
  }

  match.status = 'finished';
  match.winnerId = winnerId;
  match.finishedAt = new Date();
  await match.save();

  await Room.findByIdAndUpdate(match.roomId, { status: 'finished' });
  await emitMatchState(io, code);
}

function scheduleRoundTimeout(io, code, round) {
  const delayMs = Math.max(
    1000,
    round.guessingEndsAt.getTime() - Date.now() + 200
  );
  const timer = setTimeout(() => {
    revealAndAdvance(io, code, round._id.toString()).catch((err) =>
      console.error('Round timeout reveal error:', err)
    );
  }, delayMs);
  roundTimers.set(round._id.toString(), timer);
}

export function registerGameSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;

    socket.on('join_lobby', async ({ code }) => {
      if (!code) return;
      const upper = code.trim().toUpperCase();
      socket.join(`room:${upper}`);
      socket.data.roomCode = upper;

      const room = await Room.findOne({ code: upper });
      if (room) {
        await RoomPlayer.findOneAndUpdate(
          { roomId: room._id, playerId: userId },
          { isConnected: true, lastSeenAt: new Date() }
        );
      }

      const payload = await getSerializedRoom(upper);
      if (payload) {
        io.to(`room:${upper}`).emit('lobby_updated', payload);
      }
    });

    socket.on('toggle_ready', async ({ code }) => {
      if (!code) return;
      const upper = code.trim().toUpperCase();
      const room = await Room.findOne({ code: upper });
      if (!room) return;

      const seat = await RoomPlayer.findOne({
        roomId: room._id,
        playerId: userId,
      });
      if (!seat) return;

      seat.isReady = !seat.isReady;
      seat.lastSeenAt = new Date();
      await seat.save();

      const payload = await getSerializedRoom(upper);
      if (payload) {
        io.to(`room:${upper}`).emit('lobby_updated', payload);
      }
    });

    socket.on('leave_lobby', async ({ code }) => {
      if (!code) return;
      const upper = code.trim().toUpperCase();
      const room = await Room.findOne({ code: upper });
      if (room && room.status === 'waiting') {
        await RoomPlayer.deleteOne({ roomId: room._id, playerId: userId });
      }
      socket.leave(`room:${upper}`);
      const payload = await getSerializedRoom(upper);
      if (payload) {
        io.to(`room:${upper}`).emit('lobby_updated', payload);
      }
    });

    socket.on('start_match', async ({ code }, cb) => {
      try {
        const upper = (code || '').trim().toUpperCase();
        const room = await Room.findOne({ code: upper });
        if (!room || room.hostId.toString() !== userId) {
          cb?.({ error: 'Only host can start the match.' });
          return;
        }

        const players = await RoomPlayer.find({ roomId: room._id });
        if (players.length !== 4 || !players.every((p) => p.isReady)) {
          cb?.({ error: 'All 4 players must be joined and ready.' });
          return;
        }

        const match = await Match.create({
          roomId: room._id,
          status: 'active',
          currentRound: 1,
          totalRounds: 10,
        });

        const round1 = generateRoundData(1, false);
        const createdRound = await Round.create({
          matchId: match._id,
          roundNumber: 1,
          isTiebreaker: false,
          cupCount: round1.cupCount,
          initialBallCup: round1.initialBallCup,
          finalBallCup: round1.finalBallCup,
          shuffleSequence: round1.shuffleSequence,
          status: 'showing',
          guessingStartsAt: round1.guessingStartsAt,
          guessingEndsAt: round1.guessingEndsAt,
        });

        room.status = 'playing';
        await room.save();

        const lobbyPayload = await getSerializedRoom(upper);
        io.to(`room:${upper}`).emit('lobby_updated', lobbyPayload);
        await emitMatchState(io, upper);
        scheduleRoundTimeout(io, upper, createdRound);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    socket.on('sync_match', async ({ code }) => {
      if (!code) return;
      const upper = code.trim().toUpperCase();
      socket.join(`room:${upper}`);
      socket.data.roomCode = upper;
      await emitMatchState(io, upper);
    });

    socket.on('submit_guess', async ({ code, roundId, selectedCup }, cb) => {
      try {
        const upper = (code || '').trim().toUpperCase();
        const round = await Round.findById(roundId);
        if (!round || round.status === 'revealed') {
          cb?.({ error: 'Round is already closed.' });
          return;
        }

        if (
          typeof selectedCup !== 'number' ||
          selectedCup < 0 ||
          selectedCup >= round.cupCount
        ) {
          cb?.({ error: 'Invalid cup selection.' });
          return;
        }

        const match = await Match.findById(round.matchId);
        const membership = await RoomPlayer.findOne({
          roomId: match.roomId,
          playerId: userId,
        });
        if (!membership) {
          cb?.({ error: 'Forbidden' });
          return;
        }

        const nowMs = Date.now();
        const startMs = round.guessingStartsAt.getTime();
        const endMs = round.guessingEndsAt.getTime();

        if (nowMs < startMs - 500 || nowMs > endMs + 1500) {
          cb?.({ error: 'Guess outside valid round time window.' });
          return;
        }

        const responseMs = Math.max(0, Math.round(nowMs - startMs));

        await Guess.create({
          roundId: round._id,
          matchId: round.matchId,
          playerId: userId,
          selectedCup,
          responseMs,
        });

        await emitMatchState(io, upper);

        const guessCount = await Guess.countDocuments({ roundId: round._id });
        if (guessCount >= 4) {
          await revealAndAdvance(io, upper, round._id.toString());
        }

        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    socket.on('prepare_rematch', async ({ code }, cb) => {
      try {
        const upper = (code || '').trim().toUpperCase();
        const room = await Room.findOne({ code: upper });
        if (!room) {
          cb?.({ error: 'Room not found' });
          return;
        }
        if (room.hostId.toString() === userId && room.status === 'finished') {
          room.status = 'waiting';
          await room.save();
        }
        await RoomPlayer.findOneAndUpdate(
          { roomId: room._id, playerId: userId },
          { isReady: false, isConnected: true }
        );
        const payload = await getSerializedRoom(upper);
        io.to(`room:${upper}`).emit('lobby_updated', payload);
        cb?.({ ok: true });
      } catch (err) {
        cb?.({ error: err.message });
      }
    });

    socket.on('disconnect', async () => {
      const code = socket.data.roomCode;
      if (!code) return;
      const room = await Room.findOne({ code });
      if (room) {
        await RoomPlayer.findOneAndUpdate(
          { roomId: room._id, playerId: userId },
          { isConnected: false, lastSeenAt: new Date() }
        );
        const payload = await getSerializedRoom(code);
        if (payload) {
          io.to(`room:${code}`).emit('lobby_updated', payload);
        }
      }
    });
  });
}
