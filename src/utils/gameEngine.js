export const TOTAL_ROUNDS = 10;
export const ROUND_TIMER_SECONDS = 20;

/**
 * Returns cup count and shuffle parameters for a given round.
 * Rounds 1-5: 3 cups. Rounds 6-10 & Sudden Death: 5 cups.
 */
export function getRoundConfig(roundNumber, isTiebreaker = false) {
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

/**
 * Generates a list of [slotA, slotB] swaps to shuffle cups.
 */
export function generateShuffleSequence(cupCount, swapCount) {
  const swaps = [];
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
    swaps.push([a, b]);
  }

  return swaps;
}

/**
 * Computes round scores (+10 correct, +5 first correct, 0 otherwise)
 * and updates player stats.
 */
export function evaluateRoundResults(players, submissions, winningCupId) {
  const correctSubmissions = submissions
    .filter((s) => s.cupId === winningCupId)
    .sort((a, b) => a.responseMs - b.responseMs);

  const firstCorrectPlayerId =
    correctSubmissions.length > 0 ? correctSubmissions[0].playerId : null;

  const updatedPlayers = players.map((player) => {
    const sub = submissions.find((s) => s.playerId === player.id);
    const isCorrect = sub && sub.cupId === winningCupId;
    const isFirst = isCorrect && player.id === firstCorrectPlayerId;
    const pointsEarned = isCorrect ? 10 + (isFirst ? 5 : 0) : 0;

    const newCorrect = player.correctGuesses + (isCorrect ? 1 : 0);
    const newTotal = player.totalRounds + 1;
    const newStreak = isCorrect ? player.currentStreak + 1 : 0;
    const newBestStreak = Math.max(player.bestStreak, newStreak);
    const newTotalResponseMs =
      player.totalResponseMs + (sub ? sub.responseMs : ROUND_TIMER_SECONDS * 1000);

    return {
      ...player,
      score: player.score + pointsEarned,
      lastPointsEarned: pointsEarned,
      isFirstCorrect: isFirst,
      correctGuesses: newCorrect,
      totalRounds: newTotal,
      currentStreak: newStreak,
      bestStreak: newBestStreak,
      totalResponseMs: newTotalResponseMs,
      avgResponseMs: Math.round(newTotalResponseMs / newTotal),
      streak: newBestStreak,
    };
  });

  return { updatedPlayers, firstCorrectPlayerId };
}

/**
 * Checks if 1st place is tied among players.
 */
export function getTiedTopPlayerIds(players) {
  const maxScore = Math.max(...players.map((p) => p.score));
  const tied = players.filter((p) => p.score === maxScore);
  return tied.length > 1 ? tied.map((p) => p.id) : [];
}
