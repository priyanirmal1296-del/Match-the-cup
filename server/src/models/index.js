import mongoose from 'mongoose';

const { Schema } = mongoose;

// 1. PROFILES
const profileSchema = new Schema(
  {
    email: { type: String, sparse: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    isGuest: { type: Boolean, default: false },
    displayName: { type: String, required: true, default: 'Racer', maxlength: 20 },
    avatarId: { type: String, required: true, default: 'cyber' },
    totalPoints: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    matchesPlayed: { type: Number, default: 0 },
    totalCorrect: { type: Number, default: 0 },
    totalGuesses: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
  },
  { timestamps: true }
);
profileSchema.index({ totalPoints: -1, totalWins: -1 });

// 2. ROOMS
const roomSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, minlength: 6, maxlength: 6 },
    hostId: { type: Schema.Types.ObjectId, ref: 'Profile', required: true },
    status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
    maxPlayers: { type: Number, default: 4, min: 4, max: 4 },
  },
  { timestamps: true }
);

// 3. ROOM PLAYERS (4 seats max: 0..3)
const roomPlayerSchema = new Schema(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Profile', required: true },
    seatIndex: { type: Number, required: true, min: 0, max: 3 },
    isReady: { type: Boolean, default: false },
    isConnected: { type: Boolean, default: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
roomPlayerSchema.index({ roomId: 1, playerId: 1 }, { unique: true });
roomPlayerSchema.index({ roomId: 1, seatIndex: 1 }, { unique: true });

// 4. MATCHES
const matchSchema = new Schema(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    status: { type: String, enum: ['active', 'tiebreaker', 'finished'], default: 'active' },
    currentRound: { type: Number, default: 1 },
    totalRounds: { type: Number, default: 10 },
    winnerId: { type: Schema.Types.ObjectId, ref: 'Profile', default: null },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
matchSchema.index({ roomId: 1 });

// 5. ROUNDS (finalBallCup is select: false so it's never leaked accidentally)
const roundSchema = new Schema(
  {
    matchId: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    roundNumber: { type: Number, required: true },
    isTiebreaker: { type: Boolean, default: false },
    cupCount: { type: Number, enum: [3, 5], required: true },
    initialBallCup: { type: Number, required: true },
    finalBallCup: { type: Number, required: true, select: false },
    revealedBallCup: { type: Number, default: null },
    shuffleSequence: { type: [[Number]], required: true },
    status: { type: String, enum: ['showing', 'shuffling', 'guessing', 'revealed'], default: 'showing' },
    guessingStartsAt: { type: Date, required: true },
    guessingEndsAt: { type: Date, required: true },
    revealedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
roundSchema.index({ matchId: 1, roundNumber: 1 }, { unique: true });

// 6. GUESSES (unique per roundId + playerId to prevent duplicate guesses)
const guessSchema = new Schema(
  {
    roundId: { type: Schema.Types.ObjectId, ref: 'Round', required: true },
    matchId: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Profile', required: true },
    selectedCup: { type: Number, required: true },
    responseMs: { type: Number, required: true, min: 0 },
    isCorrect: { type: Boolean, default: null },
    isFirstCorrect: { type: Boolean, default: false },
    pointsAwarded: { type: Number, default: 0 },
  },
  { timestamps: true }
);
guessSchema.index({ roundId: 1, playerId: 1 }, { unique: true });
guessSchema.index({ matchId: 1 });

// 7. MATCH SCORES
const matchScoreSchema = new Schema(
  {
    matchId: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Profile', required: true },
    finalScore: { type: Number, default: 0 },
    correctGuesses: { type: Number, default: 0 },
    totalRounds: { type: Number, default: 0 },
    accuracyPct: { type: Number, default: 0 },
    avgResponseMs: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    placement: { type: Number, min: 1, max: 4 },
  },
  { timestamps: true }
);
matchScoreSchema.index({ matchId: 1, playerId: 1 }, { unique: true });
matchScoreSchema.index({ playerId: 1, createdAt: -1 });

export const Profile = mongoose.model('Profile', profileSchema);
export const Room = mongoose.model('Room', roomSchema);
export const RoomPlayer = mongoose.model('RoomPlayer', roomPlayerSchema);
export const Match = mongoose.model('Match', matchSchema);
export const Round = mongoose.model('Round', roundSchema);
export const Guess = mongoose.model('Guess', guessSchema);
export const MatchScore = mongoose.model('MatchScore', matchScoreSchema);
