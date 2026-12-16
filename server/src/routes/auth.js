import express from 'express';
import bcrypt from 'bcryptjs';
import { Profile } from '../models/index.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

function formatProfile(p) {
  return {
    id: p._id.toString(),
    email: p.email || null,
    isGuest: Boolean(p.isGuest),
    display_name: p.displayName,
    avatar_id: p.avatarId,
    total_points: p.totalPoints,
    total_wins: p.totalWins,
    matches_played: p.matchesPlayed,
    total_correct: p.totalCorrect,
    total_guesses: p.totalGuesses,
    best_streak: p.bestStreak,
  };
}

router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName, avatarId } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Valid email and 6+ char password required.' });
    }

    const normalized = email.trim().toLowerCase();
    const existing = await Profile.findOne({ email: normalized });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const profile = await Profile.create({
      email: normalized,
      passwordHash,
      isGuest: false,
      displayName: (displayName || 'Racer').trim().slice(0, 16),
      avatarId: avatarId || 'cyber',
    });

    const token = signToken(profile);
    res.json({ token, user: formatProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const profile = await Profile.findOne({
      email: email.trim().toLowerCase(),
    }).select('+passwordHash');

    if (!profile || !profile.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, profile.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(profile);
    res.json({ token, user: formatProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/guest', async (req, res) => {
  try {
    const { displayName, avatarId } = req.body;
    const profile = await Profile.create({
      isGuest: true,
      displayName: (displayName || 'GuestRacer').trim().slice(0, 16),
      avatarId: avatarId || 'cyber',
    });
    const token = signToken(profile);
    res.json({ token, user: formatProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const profile = await Profile.findById(req.userId);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ user: formatProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const { displayName, avatarId } = req.body;
    const profile = await Profile.findByIdAndUpdate(
      req.userId,
      {
        ...(displayName ? { displayName: displayName.trim().slice(0, 16) } : {}),
        ...(avatarId ? { avatarId } : {}),
      },
      { new: true }
    );
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json({ user: formatProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
