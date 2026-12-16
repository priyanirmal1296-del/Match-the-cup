import express from 'express';
import { MatchScore, Profile } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/leaderboard', async (_req, res) => {
  try {
    const profiles = await Profile.find({})
      .sort({ totalPoints: -1, totalWins: -1 })
      .limit(20);

    const rows = profiles.map((p, idx) => ({
      id: p._id.toString(),
      rank: idx + 1,
      name: p.displayName,
      avatar_id: p.avatarId,
      totalPoints: p.totalPoints,
      wins: p.totalWins,
      accuracy:
        p.totalGuesses > 0
          ? Math.round((p.totalCorrect / p.totalGuesses) * 100)
          : 0,
      bestStreak: p.bestStreak,
    }));

    res.json({ leaderboard: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    const history = await MatchScore.find({ playerId: req.userId })
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      history: history.map((h) => ({
        id: h._id.toString(),
        placement: h.placement,
        correct_guesses: h.correctGuesses,
        total_rounds: h.totalRounds,
        accuracy_pct: h.accuracyPct,
        final_score: h.finalScore,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/match/:matchId', requireAuth, async (req, res) => {
  try {
    const scores = await MatchScore.find({ matchId: req.params.matchId })
      .populate('playerId', 'displayName avatarId')
      .sort({ placement: 1 });

    res.json({
      scores: scores.map((s) => ({
        id: s.playerId._id.toString(),
        name: s.playerId.displayName,
        avatar_id: s.playerId.avatarId,
        score: s.finalScore,
        correctGuesses: s.correctGuesses,
        totalRounds: s.totalRounds,
        accuracyPct: s.accuracyPct,
        avgResponseMs: s.avgResponseMs,
        bestStreak: s.bestStreak,
        placement: s.placement,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
