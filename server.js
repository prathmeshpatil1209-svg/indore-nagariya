const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// Serve static game assets & local Three.js modules (zero CDN dependency!)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three')));

// Shared multiplayer room state
// Room modes: 'freeroam' | 'race' | 'poha_battle'
const rooms = new Map();

const RACE_CHECKPOINTS = [
  { x: 0, z: -26, label: 'Rajwada Start' },
  { x: 64, z: -26, label: 'MG Road East' },
  { x: 76, z: -58, label: 'Chappan Dukan' },
  { x: 96, z: 10, label: 'BRTS Corridor' },
  { x: 78, z: 68, label: 'Vijay Nagar C21' },
  { x: 0, z: 86, label: 'Patalpani Link' },
  { x: -72, z: 54, label: 'Sarafa Bazaar' },
  { x: -72, z: -24, label: 'Khajrana Turn' },
  { x: 0, z: -26, label: 'Rajwada Finish' }
];

const POHA_SPOTS = [
  { x: 72, z: -52, type: 'pickup', label: 'Chappan Poha Stall' },
  { x: 78, z: -64, type: 'pickup', label: 'Jalebi Corner' },
  { x: -72, z: 42, type: 'pickup', label: 'Sarafa Night Cart' },
  { x: 82, z: 64, type: 'drop', label: 'C21 Mall Crowd' },
  { x: 0, z: -18, type: 'drop', label: 'Rajwada Guard' },
  { x: -72, z: -60, type: 'drop', label: 'Khajrana Visitor' },
  { x: -64, z: 22, type: 'drop', label: 'Bada Sarafa Shop' },
  { x: 0, z: 102, type: 'drop', label: 'Patalpani Tourist' },
  { x: 52, z: 24, type: 'drop', label: 'iBus Stop Hungry Bhiya' }
];

function getOrCreateRoom(roomId) {
  const id = (roomId || 'INDORE-01').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16) || 'INDORE-01';
  if (!rooms.has(id)) {
    rooms.set(id, {
      id,
      players: new Map(),
      mode: 'freeroam',
      eventState: {
        active: false,
        startedAt: 0,
        endsAt: 0,
        countdownEnd: 0,
        scores: {},
        laps: {}
      },
      timeOfDay: 'sunset'
    });
  }
  return rooms.get(id);
}

function serializeRoom(room) {
  return {
    id: room.id,
    mode: room.mode,
    timeOfDay: room.timeOfDay,
    playerCount: room.players.size,
    eventState: room.eventState,
    players: Array.from(room.players.values())
  };
}

app.get('/api/rooms', (req, res) => {
  const list = Array.from(rooms.values()).map(r => ({
    id: r.id,
    mode: r.mode,
    players: r.players.size
  }));
  res.json({ rooms: list, serverTime: Date.now() });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, playersOnline: io.engine.clientsCount });
});

io.on('connection', (socket) => {
  let currentRoom = null;

  socket.on('join_room', (payload = {}) => {
    // Leave previous room if any
    if (currentRoom) {
      socket.leave(currentRoom.id);
      currentRoom.players.delete(socket.id);
      io.to(currentRoom.id).emit('player_left', { id: socket.id });
    }

    const room = getOrCreateRoom(payload.roomId);
    currentRoom = room;
    socket.join(room.id);

    const player = {
      id: socket.id,
      name: (payload.name || 'Indori Bhiya').toString().slice(0, 18),
      character: payload.character || 'bhiya',
      x: typeof payload.x === 'number' ? payload.x : (Math.random() - 0.5) * 14,
      y: typeof payload.y === 'number' ? payload.y : 0,
      z: typeof payload.z === 'number' ? payload.z : -18 + Math.random() * 6,
      rotY: 0,
      speed: 0,
      riding: false,
      vehicleType: null,
      boosting: false,
      score: 0,
      checkpoint: 0,
      lap: 1,
      carryingPoha: false,
      lastShout: ''
    };

    room.players.set(socket.id, player);

    socket.emit('room_joined', {
      selfId: socket.id,
      room: serializeRoom(room),
      raceCheckpoints: RACE_CHECKPOINTS,
      pohaSpots: POHA_SPOTS
    });

    socket.to(room.id).emit('player_joined', player);
    io.to(room.id).emit('room_meta', {
      playerCount: room.players.size,
      mode: room.mode
    });
  });

  socket.on('player_state', (data = {}) => {
    if (!currentRoom) return;
    const p = currentRoom.players.get(socket.id);
    if (!p) return;

    if (typeof data.x === 'number') p.x = data.x;
    if (typeof data.y === 'number') p.y = data.y;
    if (typeof data.z === 'number') p.z = data.z;
    if (typeof data.rotY === 'number') p.rotY = data.rotY;
    if (typeof data.speed === 'number') p.speed = data.speed;
    p.riding = !!data.riding;
    p.vehicleType = data.vehicleType || null;
    p.boosting = !!data.boosting;
    p.moving = !!data.moving;
    p.carryingPoha = !!data.carryingPoha;

    socket.to(currentRoom.id).emit('player_moved', {
      id: socket.id,
      x: p.x,
      y: p.y,
      z: p.z,
      rotY: p.rotY,
      speed: p.speed,
      riding: p.riding,
      vehicleType: p.vehicleType,
      boosting: p.boosting,
      moving: p.moving,
      carryingPoha: p.carryingPoha
    });
  });

  socket.on('shout', (payload = {}) => {
    if (!currentRoom) return;
    const p = currentRoom.players.get(socket.id);
    if (!p) return;
    const text = (payload.text || 'Bhiya poha khaya kya?').toString().slice(0, 90);
    p.lastShout = text;
    io.to(currentRoom.id).emit('player_shout', {
      id: socket.id,
      name: p.name,
      text,
      character: p.character,
      ts: Date.now()
    });
  });

  socket.on('horn', (payload = {}) => {
    if (!currentRoom) return;
    socket.to(currentRoom.id).emit('player_horn', {
      id: socket.id,
      x: payload.x || 0,
      z: payload.z || 0
    });
  });

  socket.on('set_time', (tod) => {
    if (!currentRoom) return;
    if (['morning', 'sunset', 'night'].includes(tod)) {
      currentRoom.timeOfDay = tod;
      io.to(currentRoom.id).emit('time_changed', tod);
    }
  });

  socket.on('start_mode', (mode) => {
    if (!currentRoom) return;
    if (!['freeroam', 'race', 'poha_battle'].includes(mode)) return;

    currentRoom.mode = mode;
    const now = Date.now();
    currentRoom.players.forEach(p => {
      p.score = 0;
      p.checkpoint = 0;
      p.lap = 1;
      p.carryingPoha = false;
    });

    if (mode === 'freeroam') {
      currentRoom.eventState = { active: false, startedAt: 0, endsAt: 0, countdownEnd: 0, scores: {} };
    } else if (mode === 'race') {
      currentRoom.eventState = {
        active: true,
        startedAt: now + 3500,
        countdownEnd: now + 3500,
        endsAt: now + 180000,
        winner: null,
        scores: {}
      };
    } else if (mode === 'poha_battle') {
      currentRoom.eventState = {
        active: true,
        startedAt: now + 2000,
        countdownEnd: now + 2000,
        endsAt: now + 90000,
        winner: null,
        scores: {}
      };
    }

    io.to(currentRoom.id).emit('mode_changed', {
      mode,
      eventState: currentRoom.eventState,
      serverTime: now,
      raceCheckpoints: RACE_CHECKPOINTS,
      pohaSpots: POHA_SPOTS
    });
  });

  socket.on('race_progress', (data = {}) => {
    if (!currentRoom || currentRoom.mode !== 'race' || !currentRoom.eventState.active) return;
    const p = currentRoom.players.get(socket.id);
    if (!p) return;
    p.checkpoint = data.checkpoint || 0;
    p.lap = data.lap || 1;
    p.score = p.lap * 100 + p.checkpoint;

    if (data.finished && !currentRoom.eventState.winner) {
      currentRoom.eventState.winner = { id: p.id, name: p.name };
      io.to(currentRoom.id).emit('event_winner', {
        mode: 'race',
        winnerName: p.name,
        winnerId: p.id,
        timeSec: ((Date.now() - currentRoom.eventState.startedAt) / 1000).toFixed(1)
      });
    }
    emitLeaderboard(currentRoom);
  });

  socket.on('poha_score', (delta = 1) => {
    if (!currentRoom || currentRoom.mode !== 'poha_battle' || !currentRoom.eventState.active) return;
    const p = currentRoom.players.get(socket.id);
    if (!p) return;
    p.score += Number(delta) || 1;
    emitLeaderboard(currentRoom);
  });

  socket.on('disconnect', () => {
    if (currentRoom) {
      currentRoom.players.delete(socket.id);
      io.to(currentRoom.id).emit('player_left', { id: socket.id });
      io.to(currentRoom.id).emit('room_meta', {
        playerCount: currentRoom.players.size,
        mode: currentRoom.mode
      });
      if (currentRoom.players.size === 0 && currentRoom.id !== 'INDORE-01') {
        rooms.delete(currentRoom.id);
      }
    }
  });
});

function emitLeaderboard(room) {
  const board = Array.from(room.players.values())
    .map(p => ({ id: p.id, name: p.name, score: p.score, checkpoint: p.checkpoint, lap: p.lap }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  io.to(room.id).emit('leaderboard', board);
}

// Check timed Poha Battle endings
setInterval(() => {
  const now = Date.now();
  rooms.forEach(room => {
    if (room.mode === 'poha_battle' && room.eventState.active && now >= room.eventState.endsAt) {
      room.eventState.active = false;
      const sorted = Array.from(room.players.values()).sort((a, b) => b.score - a.score);
      const top = sorted[0];
      io.to(room.id).emit('event_winner', {
        mode: 'poha_battle',
        winnerName: top ? top.name : 'Indori Bot',
        winnerId: top ? top.id : null,
        score: top ? top.score : 0
      });
    }
  });
}, 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Indore Nagariya server running on http://localhost:${PORT}`);
});
