// Socket.IO multiplayer client manager for Indore Nagariya
export class NetworkClient {
  constructor(callbacks = {}) {
    this.socket = null;
    this.connected = false;
    this.selfId = null;
    this.roomId = 'INDORE-01';
    this.callbacks = callbacks;
    this.lastSend = 0;
  }

  connect(roomId, profile) {
    this.roomId = (roomId || 'INDORE-01').toUpperCase();
    if (typeof io === 'undefined') {
      this.callbacks.onStatus?.('offline', 'Socket.IO unavailable — playing local');
      return;
    }

    if (!this.socket) {
      this.socket = io({ transports: ['websocket', 'polling'] });

      this.socket.on('connect', () => {
        this.connected = true;
        this.socket.emit('join_room', {
          roomId: this.roomId,
          name: profile.name,
          character: profile.character,
          x: profile.x,
          z: profile.z
        });
      });

      this.socket.on('disconnect', () => {
        this.connected = false;
        this.callbacks.onStatus?.('offline', 'Reconnecting...');
      });

      this.socket.on('room_joined', (data) => {
        this.selfId = data.selfId;
        this.callbacks.onRoomJoined?.(data);
      });

      this.socket.on('player_joined', (player) => {
        this.callbacks.onPlayerJoined?.(player);
      });

      this.socket.on('player_moved', (data) => {
        this.callbacks.onPlayerMoved?.(data);
      });

      this.socket.on('player_left', (data) => {
        this.callbacks.onPlayerLeft?.(data.id);
      });

      this.socket.on('player_shout', (data) => {
        this.callbacks.onPlayerShout?.(data);
      });

      this.socket.on('player_horn', (data) => {
        this.callbacks.onPlayerHorn?.(data);
      });

      this.socket.on('time_changed', (tod) => {
        this.callbacks.onTimeChanged?.(tod);
      });

      this.socket.on('mode_changed', (data) => {
        this.callbacks.onModeChanged?.(data);
      });

      this.socket.on('leaderboard', (board) => {
        this.callbacks.onLeaderboard?.(board);
      });

      this.socket.on('event_winner', (data) => {
        this.callbacks.onEventWinner?.(data);
      });

      this.socket.on('room_meta', (meta) => {
        this.callbacks.onRoomMeta?.(meta);
      });
    } else if (this.socket.connected) {
      this.socket.emit('join_room', {
        roomId: this.roomId,
        name: profile.name,
        character: profile.character,
        x: profile.x,
        z: profile.z
      });
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      this.selfId = null;
    }
  }

  sendState(state) {
    if (!this.socket || !this.connected) return;
    const now = performance.now();
    if (now - this.lastSend < 55) return; // ~18 Hz smooth sync
    this.lastSend = now;
    this.socket.emit('player_state', state);
  }

  sendShout(text) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('shout', { text });
  }

  sendHorn(x, z) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('horn', { x, z });
  }

  setMode(mode) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('start_mode', mode);
  }

  setTime(tod) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('set_time', tod);
  }

  sendRaceProgress(checkpoint, lap, finished) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('race_progress', { checkpoint, lap, finished });
  }

  sendPohaScore(delta = 1) {
    if (!this.socket || !this.connected) return;
    this.socket.emit('poha_score', delta);
  }
}
