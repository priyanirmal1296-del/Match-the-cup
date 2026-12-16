# 4-Browser-Session Multiplayer Testing Guide (MongoDB + Socket.IO)

Follow these steps to test **MATCH THE CUP – RACE ARENA** with 4 simultaneous players on your computer.

## Prerequisites
1. In `server/`, copy `server/.env.example` to `server/.env` and set your `MONGODB_URI` (MongoDB Atlas or local MongoDB) and `JWT_SECRET`.
2. In the root folder, copy `.env.example` to `.env` and set:
   ```env
   VITE_API_URL=http://localhost:4000
   ```
3. Start the MongoDB backend server (Terminal 1):
   ```powershell
   cd server
   npm run dev
   ```
4. Start the React frontend (Terminal 2):
   ```powershell
   npm run dev
   ```

## Opening 4 Separate Browser Sessions
1. **Player 1 (Host)**: Normal Chrome window → `http://localhost:5173`
2. **Player 2**: Chrome Incognito window → `http://localhost:5173`
3. **Player 3**: Microsoft Edge (normal) → `http://localhost:5173`
4. **Player 4**: Edge InPrivate (or Firefox) → `http://localhost:5173`

## Verification Checklist
- Sign in (or click **Quick Guest Play**) on all 4 browsers.
- Player 1 creates a room, shares the 6-character code or invite link, and Players 2–4 join.
- Verify **Start 4-Player Match** activates only when all 4 players are connected and ready.
- Play all 10 rounds (3 cups in Rounds 1–5, 5 cups in Rounds 6–10), verify `+10` / `+5` speed bonus, sudden-death tiebreakers, reconnection on refresh, Final Podium, Leaderboard, and Rematch.
