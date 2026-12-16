import express from 'express';
import { Room, RoomPlayer } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSixCharCode() {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export async function getSerializedRoom(code) {
  const room = await Room.findOne({ code: code.trim().toUpperCase() });
  if (!room) return null;

  const players = await RoomPlayer.find({ roomId: room._id })
    .populate('playerId', 'displayName avatarId')
    .sort({ seatIndex: 1 });

  return {
    room: {
      id: room._id.toString(),
      code: room.code,
      host_id: room.hostId.toString(),
      status: room.status,
      max_players: room.maxPlayers,
    },
    players: players.map((rp) => ({
      id: rp._id.toString(),
      room_id: rp.roomId.toString(),
      player_id: rp.playerId._id.toString(),
      seat_index: rp.seatIndex,
      is_ready: rp.isReady,
      is_connected: rp.isConnected,
      profiles: {
        id: rp.playerId._id.toString(),
        display_name: rp.playerId.displayName,
        avatar_id: rp.playerId.avatarId,
      },
    })),
  };
}

router.post('/', requireAuth, async (req, res) => {
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateSixCharCode();
      const exists = await Room.findOne({ code });
      if (exists) continue;

      const room = await Room.create({
        code,
        hostId: req.userId,
        status: 'waiting',
        maxPlayers: 4,
      });

      await RoomPlayer.create({
        roomId: room._id,
        playerId: req.userId,
        seatIndex: 0,
        isReady: false,
        isConnected: true,
      });

      const payload = await getSerializedRoom(room.code);
      return res.json(payload);
    }

    return res.status(500).json({ error: 'Could not generate unique room code.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/join', requireAuth, async (req, res) => {
  try {
    const code = (req.body.code || '').trim().toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) {
      return res.status(404).json({ error: `Room "${code}" was not found.` });
    }

    const existingSeat = await RoomPlayer.findOne({
      roomId: room._id,
      playerId: req.userId,
    });

    if (existingSeat) {
      existingSeat.isConnected = true;
      existingSeat.lastSeenAt = new Date();
      await existingSeat.save();
      const payload = await getSerializedRoom(room.code);
      return res.json(payload);
    }

    if (room.status !== 'waiting') {
      return res.status(400).json({ error: 'This match has already started.' });
    }

    const seats = await RoomPlayer.find({ roomId: room._id });
    const taken = new Set(seats.map((s) => s.seatIndex));
    const openSeat = [0, 1, 2, 3].find((idx) => !taken.has(idx));

    if (openSeat === undefined) {
      return res.status(400).json({ error: 'Room is full (4/4 players).' });
    }

    await RoomPlayer.create({
      roomId: room._id,
      playerId: req.userId,
      seatIndex: openSeat,
      isReady: false,
      isConnected: true,
    });

    const payload = await getSerializedRoom(room.code);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/quick-match', requireAuth, async (req, res) => {
  try {
    const waitingRooms = await Room.find({ status: 'waiting' })
      .sort({ createdAt: -1 })
      .limit(10);

    for (const r of waitingRooms) {
      const count = await RoomPlayer.countDocuments({ roomId: r._id });
      const alreadyIn = await RoomPlayer.findOne({
        roomId: r._id,
        playerId: req.userId,
      });
      if (alreadyIn || count < 4) {
        if (!alreadyIn) {
          const seats = await RoomPlayer.find({ roomId: r._id });
          const taken = new Set(seats.map((s) => s.seatIndex));
          const openSeat = [0, 1, 2, 3].find((idx) => !taken.has(idx));
          if (openSeat === undefined) continue;
          await RoomPlayer.create({
            roomId: r._id,
            playerId: req.userId,
            seatIndex: openSeat,
            isReady: false,
            isConnected: true,
          });
        }
        const payload = await getSerializedRoom(r.code);
        return res.json(payload);
      }
    }

    // No open room found: create one
    const code = generateSixCharCode();
    const room = await Room.create({
      code,
      hostId: req.userId,
      status: 'waiting',
      maxPlayers: 4,
    });
    await RoomPlayer.create({
      roomId: room._id,
      playerId: req.userId,
      seatIndex: 0,
      isReady: false,
      isConnected: true,
    });
    const payload = await getSerializedRoom(room.code);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/:code', requireAuth, async (req, res) => {
  try {
    const payload = await getSerializedRoom(req.params.code);
    if (!payload) return res.status(404).json({ error: 'Room not found' });
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
