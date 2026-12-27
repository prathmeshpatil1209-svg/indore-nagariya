import * as THREE from 'three';
import {
  CHARACTERS,
  LANDMARKS,
  MEME_DIALOGUES,
  SHOUT_OPTIONS,
  RACE_CHECKPOINTS,
  STORY_MISSIONS
} from './data.js';
import { IndoreWorld } from './world.js';
import {
  createCharacterMesh,
  animateCharacter,
  createVehicleMesh,
  createBeacon,
  createCollectibleProp,
  createNPCSpawnList
} from './entities.js';
import { SoundEngine } from './audio.js';
import { NetworkClient } from './network.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

class IndoreGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.bubblesLayer = document.getElementById('bubbles-layer');
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 420);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.sound = new SoundEngine();
    this.world = new IndoreWorld(this.scene);

    // State
    this.started = false;
    this.gameMode = 'story'; // 'story' | 'multiplayer'
    this.mpSubMode = 'freeroam'; // 'freeroam' | 'race' | 'poha_battle'
    this.selectedCharId = 'bhiya';
    this.playerName = 'Indori Bhiya';
    this.roomId = 'INDORE-01';

    this.cash = 100;
    this.xp = 0;
    this.currentMissionIdx = 0;
    this.missionStep = 0;
    this.missionActive = false;
    this.missionTimer = 0;
    this.completedMissions = new Set();

    // Active multiplayer or story race
    this.raceActive = false;
    this.raceCheckpoint = 0;
    this.raceLap = 1;
    this.raceTotalLaps = 2;
    this.raceCountdown = 0;
    this.pohaBattleActive = false;
    this.carryingPoha = false;
    this.pohaTarget = null;
    this.pohaScore = 0;
    this.pohaEndsAt = 0;

    // Player physics
    this.player = {
      x: 0, y: 0, z: -22,
      vx: 0, vy: 0, vz: 0,
      rotY: 0,
      speed: 0,
      onGround: true,
      riding: null,
      nitro: 100,
      boosting: false,
      moving: false,
      mesh: null
    };

    // Camera orbit controls
    this.camYaw = Math.PI;
    this.camPitch = 0.32;
    this.camPreset = 0; // 0: normal, 1: wide, 2: close
    this.draggingCam = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    // Entities
    this.vehicles = [];
    this.npcs = [];
    this.aiRacers = [];
    this.remotePlayers = new Map();
    this.activeBeacon = null;
    this.activeProps = [];
    this.bubbles = []; // { id, text, worldPos, mesh, expiresAt, kind }
    this.lastNpcTalk = 0;
    this.lastSpeedComment = 0;
    this.lastKachraBubble = 0;
    this.lastZone = '';
    this.shoutIdx = 0;

    // Input state
    this.keys = new Set();
    this.touchInput = { dx: 0, dy: 0, boost: false, drift: false };

    // Networking
    this.net = new NetworkClient({
      onRoomJoined: (d) => this.handleRoomJoined(d),
      onPlayerJoined: (p) => this.addRemotePlayer(p),
      onPlayerMoved: (d) => this.updateRemotePlayer(d),
      onPlayerLeft: (id) => this.removeRemotePlayer(id),
      onPlayerShout: (d) => this.handleRemoteShout(d),
      onPlayerHorn: (d) => this.handleRemoteHorn(d),
      onTimeChanged: (tod) => this.setTimeOfDay(tod, false),
      onModeChanged: (d) => this.handleMPModeChanged(d),
      onLeaderboard: (board) => this.renderLeaderboard(board),
      onEventWinner: (w) => this.handleEventWinner(w),
      onRoomMeta: (meta) => this.updateRoomBadge(meta),
      onStatus: (_s, msg) => this.addChatter('System', msg, 'system')
    });

    this.spawnPlayerMesh();
    this.spawnVehicles();
    this.spawnNPCs();
    this.spawnAIRacers();
    this.bindUI();
    this.bindInputs();

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);

    // Expose safe debug/QA helper on window
    window.__INDORE_GAME__ = this;
  }

  getSelectedCharConfig() {
    return CHARACTERS.find(c => c.id === this.selectedCharId) || CHARACTERS[0];
  }

  spawnPlayerMesh() {
    if (this.player.mesh) this.scene.remove(this.player.mesh);
    const cfg = this.getSelectedCharConfig();
    this.player.mesh = createCharacterMesh(cfg);
    this.player.mesh.position.set(this.player.x, this.player.y, this.player.z);
    this.scene.add(this.player.mesh);
  }

  spawnVehicles() {
    const spots = [
      { type: 'activa', color: 0xef4444, x: 5, z: -23, rot: Math.PI / 2 },
      { type: 'activa', color: 0x3b82f6, x: -7, z: -25, rot: -Math.PI / 2 },
      { type: 'bullet', color: 0x1e293b, x: 11, z: -22, rot: Math.PI / 2 },
      { type: 'activa', color: 0xf59e0b, x: 52, z: -46, rot: 0 },
      { type: 'activa', color: 0x10b981, x: 74, z: -38, rot: Math.PI },
      { type: 'bullet', color: 0xb91c1c, x: -50, z: 38, rot: Math.PI / 2 },
      { type: 'activa', color: 0xf97316, x: -64, z: 48, rot: 0 },
      { type: 'activa', color: 0xeab308, x: 60, z: 56, rot: -Math.PI / 2 },
      { type: 'bullet', color: 0x0f172a, x: -52, z: -48, rot: 0 },
      { type: 'activa', color: 0xec4899, x: -5, z: 92, rot: Math.PI / 2 }
    ];
    spots.forEach(s => {
      const mesh = createVehicleMesh(s.type, s.color);
      mesh.position.set(s.x, 0, s.z);
      mesh.rotation.y = s.rot;
      this.scene.add(mesh);
      this.vehicles.push({
        id: 'veh_' + this.vehicles.length,
        type: s.type,
        color: s.color,
        mesh,
        x: s.x, z: s.z, rotY: s.rot,
        rider: null
      });
    });
  }

  spawnNPCs() {
    createNPCSpawnList().forEach((def, idx) => {
      const mesh = createCharacterMesh({
        shirtColor: def.shirt,
        accentColor: 0x1e293b,
        pantsColor: idx % 2 === 0 ? 0x334155 : 0x451a03,
        skinColor: 0xcf9463,
        hairColor: 0x1c1412,
        accessory: def.acc
      });
      mesh.position.set(def.x, 0, def.z);
      this.scene.add(mesh);
      this.npcs.push({
        ...def,
        id: 'npc_' + idx,
        mesh,
        homeX: def.x,
        homeZ: def.z,
        targetX: def.x,
        targetZ: def.z,
        waitTimer: Math.random() * 3,
        lastSpoke: 0,
        moving: false
      });
    });
  }

  spawnAIRacers() {
    const rivals = [
      { name: 'Bunty Nitro', color: 0x38bdf8, shirt: 0x0284c7, speed: 24 },
      { name: 'Sev Don', color: 0xf97316, shirt: 0xea580c, speed: 26 },
      { name: 'Chappan Flash', color: 0xa855f7, shirt: 0x9333ea, speed: 22.5 }
    ];
    rivals.forEach((r, i) => {
      const veh = createVehicleMesh('activa', r.color);
      const rider = createCharacterMesh({ shirtColor: r.shirt, accessory: 'cap', skinColor: 0xcf9463 });
      veh.add(rider);
      animateCharacter(rider, 0, false, true, 1);
      veh.visible = false;
      this.scene.add(veh);
      this.aiRacers.push({
        ...r,
        mesh: veh,
        rider,
        checkpoint: 0,
        lap: 1,
        x: -3 + i * 3,
        z: -26,
        rotY: Math.PI / 2,
        active: false
      });
    });
  }

  bindUI() {
    // Character selector cards
    const charGrid = document.getElementById('char-grid');
    if (charGrid) {
      charGrid.innerHTML = CHARACTERS.map(c => `
        <button class="char-card ${c.id === this.selectedCharId ? 'active' : ''}" data-char="${c.id}">
          <span class="char-swatch" style="background:#${c.shirtColor.toString(16).padStart(6, '0')}"></span>
          <div class="char-info">
            <strong>${c.name}</strong>
            <small>${c.role}</small>
          </div>
        </button>
      `).join('');
      charGrid.querySelectorAll('.char-card').forEach(btn => {
        btn.addEventListener('click', () => {
          this.selectedCharId = btn.dataset.char;
          charGrid.querySelectorAll('.char-card').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.spawnPlayerMesh();
        });
      });
    }

    // Populate Shout menu options
    const shoutRow = document.getElementById('shout-quick-list');
    if (shoutRow) {
      shoutRow.innerHTML = SHOUT_OPTIONS.map(s => `
        <button class="shout-pill" data-text="${s.replace(/"/g, '&quot;')}">${s}</button>
      `).join('');
      shoutRow.querySelectorAll('.shout-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          this.triggerShout(btn.dataset.text);
          document.getElementById('shout-modal').classList.add('hidden');
        });
      });
    }

    // Start buttons
    document.getElementById('btn-play-story')?.addEventListener('click', () => this.startGame('story'));
    document.getElementById('btn-play-mp')?.addEventListener('click', () => this.startGame('multiplayer'));

    // Top HUD Controls
    document.getElementById('btn-tod')?.addEventListener('click', () => this.cycleTimeOfDay());
    document.getElementById('btn-sound')?.addEventListener('click', () => {
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      document.getElementById('btn-sound').textContent = muted ? '🔇' : '🔊';
    });
    document.getElementById('btn-voice')?.addEventListener('click', () => {
      this.sound.unlock();
      this.sound.voiceEnabled = !this.sound.voiceEnabled;
      const el = document.getElementById('btn-voice');
      el.classList.toggle('active', this.sound.voiceEnabled);
      this.toast(this.sound.voiceEnabled ? 'NPC Voice ON (en-IN)' : 'NPC Voice OFF');
    });
    document.getElementById('btn-map')?.addEventListener('click', () => this.toggleModal('map-modal'));
    document.getElementById('btn-missions')?.addEventListener('click', () => this.toggleModal('missions-modal'));
    document.getElementById('btn-controls')?.addEventListener('click', () => this.toggleModal('controls-modal'));

    // Close buttons
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close)?.classList.add('hidden');
      });
    });

    // MP Room / Mode buttons
    document.getElementById('btn-mp-join')?.addEventListener('click', () => {
      const code = document.getElementById('mp-room-input')?.value.trim() || 'INDORE-01';
      this.roomId = code.toUpperCase();
      this.net.connect(this.roomId, {
        name: this.playerName,
        character: this.selectedCharId,
        x: this.player.x,
        z: this.player.z
      });
      this.toast(`Joining room ${this.roomId}...`);
    });
    document.getElementById('btn-mp-freeroam')?.addEventListener('click', () => this.net.setMode('freeroam'));
    document.getElementById('btn-mp-race')?.addEventListener('click', () => this.net.setMode('race'));
    document.getElementById('btn-mp-poha')?.addEventListener('click', () => this.net.setMode('poha_battle'));

    // Mission Modal Start Actions
    this.renderMissionModal();
    this.renderMapModal();

    // Banner action
    document.getElementById('banner-next-btn')?.addEventListener('click', () => {
      document.getElementById('mission-banner').classList.add('hidden');
      if (this.gameMode === 'story' && this.currentMissionIdx < STORY_MISSIONS.length) {
        this.startStoryMission(this.currentMissionIdx);
      }
    });

    // Mobile buttons
    document.getElementById('mob-ride')?.addEventListener('click', () => this.toggleRide());
    document.getElementById('mob-horn')?.addEventListener('click', () => this.honkHorn());
    document.getElementById('mob-shout')?.addEventListener('click', () => this.triggerShout());
    document.getElementById('mob-jump')?.addEventListener('click', () => this.jumpOrDrift());
    const boostBtn = document.getElementById('mob-boost');
    if (boostBtn) {
      boostBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchInput.boost = true; });
      boostBtn.addEventListener('touchend', () => { this.touchInput.boost = false; });
    }
    this.bindVirtualJoystick();
  }

  bindVirtualJoystick() {
    const pad = document.getElementById('joystick-pad');
    const knob = document.getElementById('joystick-knob');
    if (!pad || !knob) return;
    let active = false;
    let cx = 0, cy = 0;

    const handleMove = (clientX, clientY) => {
      const dx = clientX - cx;
      const dy = clientY - cy;
      const maxR = 40;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const ang = Math.atan2(dy, dx);
      knob.style.transform = `translate(${Math.cos(ang) * clamped}px, ${Math.sin(ang) * clamped}px)`;
      this.touchInput.dx = (Math.cos(ang) * clamped) / maxR;
      this.touchInput.dy = (Math.sin(ang) * clamped) / maxR;
    };

    pad.addEventListener('touchstart', (e) => {
      active = true;
      const rect = pad.getBoundingClientRect();
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    pad.addEventListener('touchmove', (e) => {
      if (!active) return;
      handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    pad.addEventListener('touchend', () => {
      active = false;
      knob.style.transform = 'translate(0, 0)';
      this.touchInput.dx = 0;
      this.touchInput.dy = 0;
    });
  }

  bindInputs() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const code = e.code;
      this.keys.add(code);
      if (!this.started) return;

      if (code === 'KeyE' || code === 'KeyF') this.toggleRide();
      if (code === 'KeyH') this.honkHorn();
      if (code === 'KeyQ') this.triggerShout();
      if (code === 'KeyG') this.toggleModal('shout-modal');
      if (code === 'KeyT') this.cycleTimeOfDay();
      if (code === 'KeyV') this.cycleCameraPreset();
      if (code === 'KeyM') this.toggleModal('map-modal');
      if (code === 'Tab') { e.preventDefault(); this.toggleModal('missions-modal'); }
      if (code === 'Space') { e.preventDefault(); this.jumpOrDrift(); }
      if (code === 'Escape') {
        document.querySelectorAll('.game-modal').forEach(m => m.classList.add('hidden'));
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Smooth Mouse Drag Camera Orbit
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.started) return;
      this.sound.unlock();
      this.draggingCam = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.draggingCam) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0055;
      this.camPitch = Math.max(0.12, Math.min(0.88, this.camPitch + dy * 0.004));
    });
    window.addEventListener('pointerup', () => {
      this.draggingCam = false;
    });
  }

  startGame(mode) {
    this.sound.unlock();
    this.gameMode = mode;
    const nameInput = document.getElementById('player-name-input');
    this.playerName = (nameInput?.value.trim() || this.getSelectedCharConfig().name);
    const roomInput = document.getElementById('title-room-input');
    this.roomId = (roomInput?.value.trim() || 'INDORE-01').toUpperCase();

    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    this.started = true;
    document.activeElement?.blur?.();
    this.canvas.focus?.();

    // Position facing MG Road & nearest Activa
    this.player.x = 0;
    this.player.z = -22;
    this.player.rotY = Math.PI / 2;
    this.camYaw = -Math.PI / 2;
    this.spawnPlayerMesh();

    this.addChatter('Welcome', `Indore Nagariya me swagat hai, ${this.playerName}! Press E near an Activa to ride.`, 'system');

    if (mode === 'story') {
      document.getElementById('mp-panel-section').classList.add('hidden');
      document.getElementById('mp-status-pill').classList.add('hidden');
      this.startStoryMission(0);
    } else {
      document.getElementById('mp-panel-section').classList.remove('hidden');
      document.getElementById('mp-status-pill').classList.remove('hidden');
      this.updateMissionHUD('ONLINE FREE ROAM', `Room ${this.roomId} — Meet players, honk horns & shout Indori memes!`, '');
      this.net.connect(this.roomId, {
        name: this.playerName,
        character: this.selectedCharId,
        x: this.player.x,
        z: this.player.z
      });
    }
  }

  toggleModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const wasHidden = el.classList.contains('hidden');
    document.querySelectorAll('.game-modal').forEach(m => m.classList.add('hidden'));
    if (wasHidden) el.classList.remove('hidden');
  }

  renderMissionModal() {
    const list = document.getElementById('missions-list');
    if (!list) return;
    list.innerHTML = STORY_MISSIONS.map((m, idx) => `
      <div class="mission-row ${this.completedMissions.has(m.id) ? 'done' : ''} ${this.missionActive && this.currentMissionIdx === idx ? 'active' : ''}">
        <div>
          <span class="mission-ch">${m.chapter}</span>
          <h4>${m.title}</h4>
          <p>${m.desc}</p>
          <small>Reward: ₹${m.rewardCash} • ${m.rewardXP} XP</small>
        </div>
        <button class="btn-small" data-mission-idx="${idx}">
          ${this.completedMissions.has(m.id) ? 'Replay' : 'Play'}
        </button>
      </div>
    `).join('');
    list.querySelectorAll('[data-mission-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.gameMode = 'story';
        this.startStoryMission(Number(btn.dataset.missionIdx));
        document.getElementById('missions-modal').classList.add('hidden');
      });
    });
  }

  renderMapModal() {
    const grid = document.getElementById('fast-travel-grid');
    if (!grid) return;
    grid.innerHTML = LANDMARKS.map(l => `
      <button class="landmark-btn" data-lm="${l.id}">
        <span class="lm-dot" style="background:${l.color}"></span>
        <div>
          <strong>${l.name}</strong>
          <small>${l.desc}</small>
        </div>
      </button>
    `).join('');
    grid.querySelectorAll('.landmark-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lm = LANDMARKS.find(x => x.id === btn.dataset.lm);
        if (lm) {
          this.teleportTo(lm.spawnX, lm.spawnZ);
          this.toast(`Fast-traveled to ${lm.name}!`);
          this.addChatter('Indore Tour', pick(MEME_DIALOGUES[lm.id] || MEME_DIALOGUES.general), 'npc');
          document.getElementById('map-modal').classList.add('hidden');
        }
      });
    });
  }

  teleportTo(x, z) {
    this.player.x = x;
    this.player.z = z;
    this.player.speed = 0;
    if (this.player.riding) {
      this.player.riding.x = x;
      this.player.riding.z = z;
      this.player.riding.mesh.position.set(x, 0, z);
    }
    this.player.mesh.position.set(x, 0, z);
  }

  cycleTimeOfDay() {
    const order = ['morning', 'sunset', 'night'];
    const next = order[(order.indexOf(this.world.timeOfDay) + 1) % order.length];
    this.setTimeOfDay(next, true);
  }

  setTimeOfDay(tod, broadcast = false) {
    this.world.applyTimeOfDay(tod);
    const icons = { morning: '🌅 Morning', sunset: '🌇 Sunset', night: '🌙 Sarafa' };
    const btn = document.getElementById('btn-tod');
    if (btn) btn.textContent = icons[tod] || '🌇 Sunset';
    if (broadcast && this.gameMode === 'multiplayer') {
      this.net.setTime(tod);
    }
  }

  cycleCameraPreset() {
    this.camPreset = (this.camPreset + 1) % 3;
    const labels = ['Normal Cam', 'Wide Action Cam', 'Close Cam'];
    this.toast(labels[this.camPreset]);
  }

  startStoryMission(idx) {
    const mission = STORY_MISSIONS[idx];
    if (!mission) return;
    this.clearMissionObjects();

    this.currentMissionIdx = idx;
    this.missionStep = 0;
    this.missionActive = true;
    this.missionTimer = mission.timerSec || 0;
    if (mission.timeOfDay) this.setTimeOfDay(mission.timeOfDay, false);

    this.addChatter(mission.title, mission.introLine, 'story');
    this.showBubbleForPlayer(mission.introLine, 'story');

    if (mission.isRace) {
      this.startRace(mission.laps || 2, true);
    } else {
      this.spawnCurrentMissionObjective();
    }
    this.renderMissionModal();
  }

  clearMissionObjects() {
    if (this.activeBeacon) {
      this.scene.remove(this.activeBeacon);
      this.activeBeacon = null;
    }
    this.activeProps.forEach(p => this.scene.remove(p.mesh));
    this.activeProps = [];
    this.raceActive = false;
    this.aiRacers.forEach(r => { r.active = false; r.mesh.visible = false; });
    this.player.mesh.userData.pohaBox.visible = false;
    this.carryingPoha = false;
  }

  spawnCurrentMissionObjective() {
    const mission = STORY_MISSIONS[this.currentMissionIdx];
    const obj = mission.objectives[this.missionStep];
    if (!obj) {
      this.completeStoryMission(mission);
      return;
    }
    if (this.activeBeacon) this.scene.remove(this.activeBeacon);
    this.activeBeacon = createBeacon(obj.prop === 'litter' ? 0x10b981 : 0xf59e0b, obj.radius * 0.65);
    this.activeBeacon.position.set(obj.x, 0, obj.z);
    this.scene.add(this.activeBeacon);

    if (obj.type === 'collect') {
      const propMesh = createCollectibleProp(obj.prop || 'food');
      propMesh.position.set(obj.x, 0, obj.z);
      this.scene.add(propMesh);
      this.activeProps.push({ mesh: propMesh, x: obj.x, z: obj.z, radius: obj.radius });
    }

    this.updateMissionHUD(
      `${mission.chapter}: ${mission.title}`,
      obj.label,
      this.missionTimer > 0 ? `${Math.ceil(this.missionTimer)}s` : `${this.missionStep + 1}/${mission.objectives.length}`
    );
  }

  completeStoryMission(mission) {
    this.clearMissionObjects();
    this.missionActive = false;
    this.completedMissions.add(mission.id);
    this.cash += mission.rewardCash;
    this.xp += mission.rewardXP;
    this.sound.playMissionComplete();
    this.updateCurrencyHUD();
    this.addChatter('Mission Complete', mission.completeLine, 'story');

    const banner = document.getElementById('mission-banner');
    document.getElementById('banner-title').textContent = `${mission.title} Complete!`;
    document.getElementById('banner-line').textContent = `"${mission.completeLine}"`;
    document.getElementById('banner-reward').textContent = `+₹${mission.rewardCash}  •  +${mission.rewardXP} XP`;

    const nextBtn = document.getElementById('banner-next-btn');
    this.currentMissionIdx = mission.id; // id is 1-based = next index
    if (this.currentMissionIdx < STORY_MISSIONS.length) {
      nextBtn.textContent = `Start ${STORY_MISSIONS[this.currentMissionIdx].chapter}`;
      nextBtn.classList.remove('hidden');
    } else {
      nextBtn.textContent = 'Free Roam Indore';
      nextBtn.classList.add('hidden');
      document.getElementById('banner-title').textContent = 'Golden Sev Champion!';
    }
    banner.classList.remove('hidden');
    this.renderMissionModal();
  }

  startRace(totalLaps = 2, withAI = false) {
    this.raceActive = true;
    this.raceCheckpoint = 1;
    this.raceLap = 1;
    this.raceTotalLaps = totalLaps;
    this.raceCountdown = 3.2;

    // Auto-mount player onto nearest/default Activa at Rajwada Start!
    if (!this.player.riding) {
      const v = this.vehicles[0];
      if (v) {
        this.mountVehicle(v);
      }
    }
    this.teleportTo(0, -26);
    this.player.rotY = Math.PI / 2;
    this.camYaw = -Math.PI / 2;
    this.player.speed = 0;

    if (this.activeBeacon) this.scene.remove(this.activeBeacon);
    const cp = RACE_CHECKPOINTS[this.raceCheckpoint];
    this.activeBeacon = createBeacon(0xef4444, 5.5);
    this.activeBeacon.position.set(cp.x, 0, cp.z);
    this.scene.add(this.activeBeacon);

    if (withAI) {
      this.aiRacers.forEach((r, i) => {
        r.active = true;
        r.mesh.visible = true;
        r.checkpoint = 1;
        r.lap = 1;
        r.x = -3.5 + i * 3.5;
        r.z = -28 - (i % 2) * 2.5;
        r.mesh.position.set(r.x, 0, r.z);
      });
    }

    this.sound.playBeep(false);
    this.updateMissionHUD('ACTIVA STREET RACE', `Next: ${cp.label}`, `LAP 1/${totalLaps}`);
  }

  startPohaBattle() {
    this.pohaBattleActive = true;
    this.pohaScore = 0;
    this.carryingPoha = false;
    this.player.mesh.userData.pohaBox.visible = false;
    this.pickNextPohaSpot('pickup');
    this.toast('Poha Delivery Battle LIVE! Grab Poha & rush to hungry buyers!');
  }

  pickNextPohaSpot(type) {
    const spots = [
      { x: 72, z: -52, type: 'pickup', label: 'Chappan Poha Stall' },
      { x: 78, z: -64, type: 'pickup', label: 'Jalebi Corner' },
      { x: -72, z: 42, type: 'pickup', label: 'Sarafa Night Cart' },
      { x: 82, z: 64, type: 'drop', label: 'C21 Mall Crowd' },
      { x: 0, z: -18, type: 'drop', label: 'Rajwada Guard' },
      { x: -72, z: -60, type: 'drop', label: 'Khajrana Visitor' },
      { x: 0, z: 100, type: 'drop', label: 'Patalpani Tourist' }
    ].filter(s => s.type === type);
    const chosen = pick(spots);
    this.pohaTarget = chosen;
    if (this.activeBeacon) this.scene.remove(this.activeBeacon);
    this.activeBeacon = createBeacon(type === 'pickup' ? 0xf59e0b : 0x10b981, 4.5);
    this.activeBeacon.position.set(chosen.x, 0, chosen.z);
    this.scene.add(this.activeBeacon);
    this.updateMissionHUD(
      'POHA DELIVERY BATTLE',
      `${type === 'pickup' ? 'Pick up' : 'Deliver'} at ${chosen.label}`,
      `Score: ${this.pohaScore}`
    );
  }

  toggleRide() {
    if (this.player.riding) {
      const v = this.player.riding;
      v.rider = null;
      this.player.riding = null;
      this.player.x = v.x + Math.cos(v.rotY) * 1.9;
      this.player.z = v.z - Math.sin(v.rotY) * 1.9;
      this.player.speed = 0;
      this.scene.add(this.player.mesh);
      this.player.mesh.position.set(this.player.x, 0, this.player.z);
      this.toast('Dismounted vehicle');
      return;
    }

    // Find closest unoccupied vehicle within 5.5m
    let best = null;
    let bestD = 5.5;
    for (const v of this.vehicles) {
      if (v.rider) continue;
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    if (best) {
      this.mountVehicle(best);
      this.toast(`Riding ${best.type === 'bullet' ? 'Bullet Bike' : 'Indori Activa'}! Shift = Nitro`);
    } else {
      // Talk to closest NPC if no vehicle nearby
      const npc = this.getClosestNPC(6.5);
      if (npc) {
        this.npcSpeak(npc, MEME_DIALOGUES[npc.zone] || MEME_DIALOGUES.general);
      } else {
        this.toast('Get closer to an Activa/Bike (E) to ride!');
      }
    }
  }

  mountVehicle(v) {
    v.rider = this.player;
    this.player.riding = v;
    v.mesh.add(this.player.mesh);
    this.player.mesh.position.set(0, 0.25, -0.3);
    this.player.mesh.rotation.set(0, 0, 0);
    this.player.x = v.x;
    this.player.z = v.z;
    this.player.rotY = v.rotY;
    animateCharacter(this.player.mesh, this.elapsed, false, true, 0);
  }

  jumpOrDrift() {
    if (this.player.riding) {
      // Handbrake drift boost puff handled in physics loop
      return;
    }
    if (this.player.onGround) {
      this.player.vy = 9.8;
      this.player.onGround = false;
      this.sound.playJump();
    }
  }

  honkHorn() {
    this.sound.unlock();
    this.sound.playHorn();
    if (this.gameMode === 'multiplayer') {
      this.net.sendHorn(this.player.x, this.player.z);
    }
    const npc = this.getClosestNPC(16);
    if (npc) {
      this.npcSpeak(npc, MEME_DIALOGUES.horn, true);
    } else {
      this.showBubbleForPlayer('Pee-Pee! Side de bhiya! 🛵', 'shout');
    }
  }

  triggerShout(customText) {
    const text = customText || SHOUT_OPTIONS[this.shoutIdx++ % SHOUT_OPTIONS.length];
    this.showBubbleForPlayer(text, 'shout');
    this.addChatter(this.playerName, text, 'self');
    this.sound.speak(text.replace(/[^\w\s!?.,']/g, ''));
    if (this.gameMode === 'multiplayer') {
      this.net.sendShout(text);
    }
  }

  getClosestNPC(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      const d = Math.hypot(n.mesh.position.x - this.player.x, n.mesh.position.z - this.player.z);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  npcSpeak(npc, pool, force = false) {
    const now = Date.now();
    if (!force && now - npc.lastSpoke < 7000) return;
    npc.lastSpoke = now;
    this.lastNpcTalk = now;
    const filtered = pool.filter(t => t !== this._lastNpcLine);
    const text = pick(filtered.length ? filtered : pool);
    this._lastNpcLine = text;
    this.spawnBubble('npc_' + npc.id, npc.name, text, npc.mesh, 3.0, 'npc', 4200);
    this.addChatter(npc.name, text, 'npc');
    if (force) this.sound.speak(text);
  }

  showBubbleForPlayer(text, kind = 'shout') {
    const target = this.player.riding ? this.player.riding.mesh : this.player.mesh;
    this.spawnBubble('self_bubble', this.playerName, text, target, 3.1, kind, 3600);
  }

  spawnBubble(id, sender, text, anchorObj, yOffset, kind = 'npc', duration = 4000) {
    // Replace existing bubble for same id
    this.bubbles = this.bubbles.filter(b => {
      if (b.id === id) {
        b.el.remove();
        return false;
      }
      return true;
    });
    const el = document.createElement('div');
    el.className = `speech-bubble kind-${kind}`;
    el.innerHTML = `<span class="sb-name">${sender}</span><span class="sb-text">${text}</span>`;
    this.bubblesLayer.appendChild(el);
    this.bubbles.push({
      id, el, anchorObj, yOffset, expiresAt: Date.now() + duration
    });
  }

  addChatter(sender, text, kind = 'npc') {
    const feed = document.getElementById('chatter-feed');
    if (!feed) return;
    const row = document.createElement('div');
    row.className = `chat-line kind-${kind}`;
    row.innerHTML = `<strong>${sender}:</strong> ${text}`;
    feed.appendChild(row);
    while (feed.children.length > 5) feed.firstChild.remove();
  }

  toast(msg) {
    const box = document.getElementById('toast-box');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => box.classList.remove('show'), 2600);
  }

  updateMissionHUD(title, obj, badge) {
    document.getElementById('hud-mission-title').textContent = title;
    document.getElementById('hud-mission-obj').textContent = obj;
    document.getElementById('hud-mission-badge').textContent = badge;
  }

  updateCurrencyHUD() {
    document.getElementById('hud-cash').textContent = `₹${this.cash}`;
    document.getElementById('hud-xp').textContent = `${this.xp} XP`;
  }

  // --- Multiplayer Callbacks ---
  handleRoomJoined(data) {
    this.updateRoomBadge({ playerCount: data.room.playerCount, mode: data.room.mode });
    this.remotePlayers.forEach(rp => this.scene.remove(rp.mesh));
    this.remotePlayers.clear();
    data.room.players.forEach(p => {
      if (p.id !== data.selfId) this.addRemotePlayer(p);
    });
    this.toast(`Connected to room ${data.room.id}!`);
  }

  addRemotePlayer(p) {
    if (this.remotePlayers.has(p.id)) return;
    const cfg = CHARACTERS.find(c => c.id === p.character) || CHARACTERS[0];
    const group = new THREE.Group();
    const charMesh = createCharacterMesh(cfg);
    group.add(charMesh);
    const vehMesh = createVehicleMesh('activa', cfg.shirtColor);
    vehMesh.visible = false;
    group.add(vehMesh);
    group.position.set(p.x || 0, p.y || 0, p.z || -18);
    this.scene.add(group);
    this.remotePlayers.set(p.id, {
      ...p,
      mesh: group,
      charMesh,
      vehMesh,
      targetX: p.x || 0,
      targetY: p.y || 0,
      targetZ: p.z || -18,
      targetRotY: p.rotY || 0
    });
    this.addChatter(p.name, 'joined Indore Nagariya!', 'system');
  }

  updateRemotePlayer(d) {
    const rp = this.remotePlayers.get(d.id);
    if (!rp) return;
    rp.targetX = d.x;
    rp.targetY = d.y;
    rp.targetZ = d.z;
    rp.targetRotY = d.rotY;
    rp.riding = d.riding;
    rp.moving = d.moving;
    rp.speed = d.speed;
  }

  removeRemotePlayer(id) {
    const rp = this.remotePlayers.get(id);
    if (!rp) return;
    this.scene.remove(rp.mesh);
    this.remotePlayers.delete(id);
  }

  handleRemoteShout(d) {
    if (d.id === this.net.selfId) return;
    const rp = this.remotePlayers.get(d.id);
    if (rp) {
      this.spawnBubble('rp_' + d.id, d.name, d.text, rp.mesh, 3.0, 'shout', 4200);
    }
    this.addChatter(d.name, d.text, 'shout');
  }

  handleRemoteHorn(d) {
    const dist = Math.hypot(d.x - this.player.x, d.z - this.player.z);
    if (dist < 45) this.sound.playHorn();
  }

  handleMPModeChanged(d) {
    this.mpSubMode = d.mode;
    this.clearMissionObjects();
    if (d.mode === 'freeroam') {
      this.pohaBattleActive = false;
      this.updateMissionHUD('ONLINE FREE ROAM', `Room ${this.roomId} — Explore Indore together!`, '');
      document.getElementById('mp-leaderboard').classList.add('hidden');
    } else if (d.mode === 'race') {
      this.pohaBattleActive = false;
      this.startRace(2, false);
      document.getElementById('mp-leaderboard').classList.remove('hidden');
    } else if (d.mode === 'poha_battle') {
      this.pohaEndsAt = d.eventState.endsAt;
      this.startPohaBattle();
      document.getElementById('mp-leaderboard').classList.remove('hidden');
    }
  }

  renderLeaderboard(board) {
    const box = document.getElementById('mp-leaderboard-rows');
    if (!box) return;
    box.innerHTML = board.map((b, i) => `
      <div class="lb-row"><span>#${i + 1} ${b.name}</span><strong>${b.score}</strong></div>
    `).join('');
  }

  handleEventWinner(w) {
    this.sound.playMissionComplete();
    this.toast(`🏆 ${w.winnerName} won ${w.mode === 'race' ? 'the Street Race!' : 'Poha Battle!'}`);
    this.addChatter('CHAMPION', `${w.winnerName} wins ${w.mode}!`, 'story');
  }

  updateRoomBadge(meta) {
    const el = document.getElementById('mp-status-pill');
    if (el) el.textContent = `🟢 ${this.roomId} • ${meta.playerCount} Online`;
  }

  // --- Collision Resolver ---
  resolveCollisions(nx, nz, radius = 0.75) {
    let x = Math.max(-124, Math.min(124, nx));
    let z = Math.max(-116, Math.min(108, nz));
    for (const c of this.world.colliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const px = c.halfW + radius - Math.abs(dx);
      const pz = c.halfD + radius - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) x += dx < 0 ? -px : px;
        else z += dz < 0 ? -pz : pz;
      }
    }
    return { x, z };
  }

  updatePlayer(dt) {
    if (this.raceActive && this.raceCountdown > 0) {
      this.raceCountdown -= dt;
      const sec = Math.ceil(this.raceCountdown);
      document.getElementById('countdown-overlay').classList.remove('hidden');
      document.getElementById('countdown-overlay').textContent = sec > 0 ? sec : 'GO!';
      if (this.raceCountdown <= 0) {
        this.sound.playBeep(true);
        setTimeout(() => document.getElementById('countdown-overlay').classList.add('hidden'), 650);
      }
      return;
    }

    const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0)
              - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0)
              - this.touchInput.dy;
    const turn = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
               - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0)
               + this.touchInput.dx;
    const wantBoost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchInput.boost;
    const wantDrift = this.keys.has('Space');
    const cfg = this.getSelectedCharConfig();

    if (this.player.riding) {
      const v = this.player.riding;
      const boosting = wantBoost && this.player.nitro > 2 && fwd > 0;
      this.player.boosting = boosting;
      if (boosting) {
        this.player.nitro = Math.max(0, this.player.nitro - dt * 32);
      } else {
        this.player.nitro = Math.min(100, this.player.nitro + dt * 16 * cfg.boostBonus);
      }

      const maxSpd = (boosting ? v.mesh.userData.boostSpeed : v.mesh.userData.maxSpeed) * cfg.speedBonus;
      const accel = v.mesh.userData.accel * (boosting ? 1.55 : 1);

      if (Math.abs(fwd) > 0.05) {
        this.player.speed += fwd * accel * dt;
      } else {
        this.player.speed *= Math.pow(0.2, dt);
      }
      this.player.speed = Math.max(-10, Math.min(maxSpd, this.player.speed));

      // Tight steering responsive at all speeds, extra snappy on drift!
      const steerDir = this.player.speed >= -0.5 ? 1 : -1;
      const steerRate = (wantDrift ? 3.2 : 2.25) * (Math.min(1, Math.abs(this.player.speed) / 6));
      if (Math.abs(turn) > 0.05) {
        v.rotY -= turn * steerRate * steerDir * dt;
      }

      const nx = v.x + Math.sin(v.rotY) * this.player.speed * dt;
      const nz = v.z + Math.cos(v.rotY) * this.player.speed * dt;
      const res = this.resolveCollisions(nx, nz, 1.05);
      if (Math.abs(res.x - nx) > 0.25 || Math.abs(res.z - nz) > 0.25) {
        this.player.speed *= 0.6;
      }
      v.x = res.x;
      v.z = res.z;
      v.mesh.position.set(v.x, 0, v.z);
      v.mesh.rotation.y = v.rotY;
      // Subtle lean into corners!
      v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, -turn * 0.22 * (Math.abs(this.player.speed) / 25), dt * 8);

      // Spin wheels & exhaust flame
      v.mesh.userData.fWheel.rotation.x += this.player.speed * dt * 2.5;
      v.mesh.userData.rWheel.rotation.x += this.player.speed * dt * 2.5;
      v.mesh.userData.flame.visible = boosting;
      if (boosting) v.mesh.userData.flame.scale.set(1, 0.8 + Math.random() * 0.6, 1);

      this.player.x = v.x;
      this.player.z = v.z;
      this.player.rotY = v.rotY;
      this.player.moving = Math.abs(this.player.speed) > 0.8;

      // Funny speeding comment from NPC!
      if (this.player.speed > 26 && Date.now() - this.lastSpeedComment > 11000) {
        const npc = this.getClosestNPC(18);
        if (npc) {
          this.lastSpeedComment = Date.now();
          this.npcSpeak(npc, MEME_DIALOGUES.speed, false);
        }
      }

      // Auto-align camera smoothly behind scooter when riding
      if (!this.draggingCam) {
        const targetYaw = v.rotY + Math.PI;
        let diff = targetYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 4.5);
      }

      // Engine sound & speedometer UI
      this.sound.updateEngine(this.player.speed / v.mesh.userData.maxSpeed, true, boosting);
      document.getElementById('speedo-wrap').classList.remove('hidden');
      document.getElementById('speed-val').textContent = Math.round(Math.abs(this.player.speed) * 2.8);
      document.getElementById('nitro-fill').style.width = `${this.player.nitro}%`;
    } else {
      // On-foot crisp 3rd-person movement relative to camera!
      this.sound.updateEngine(0, false, false);
      document.getElementById('speedo-wrap').classList.add('hidden');
      this.player.boosting = wantBoost && this.player.nitro > 5;
      if (this.player.boosting) this.player.nitro = Math.max(0, this.player.nitro - dt * 18);
      else this.player.nitro = Math.min(100, this.player.nitro + dt * 20);

      let moveX = 0, moveZ = 0;
      if (Math.abs(fwd) > 0.05 || Math.abs(turn) > 0.05) {
        const camFwdX = -Math.sin(this.camYaw);
        const camFwdZ = -Math.cos(this.camYaw);
        const camRightX = Math.cos(this.camYaw);
        const camRightZ = -Math.sin(this.camYaw);
        moveX = camFwdX * fwd + camRightX * turn;
        moveZ = camFwdZ * fwd + camRightZ * turn;
        const len = Math.hypot(moveX, moveZ) || 1;
        moveX /= len;
        moveZ /= len;

        const targetRot = Math.atan2(moveX, moveZ);
        let diff = targetRot - this.player.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.rotY += diff * Math.min(1, dt * 12);
      }

      const spd = (this.player.boosting ? 13.5 : 8.5) * cfg.speedBonus;
      const nx = this.player.x + moveX * spd * dt;
      const nz = this.player.z + moveZ * spd * dt;
      const res = this.resolveCollisions(nx, nz, 0.65);
      this.player.x = res.x;
      this.player.z = res.z;
      this.player.speed = Math.hypot(moveX, moveZ) * spd;
      this.player.moving = Math.hypot(moveX, moveZ) > 0.1;

      // Gravity & jump
      if (!this.player.onGround) {
        this.player.vy -= 26 * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y <= 0) {
          this.player.y = 0;
          this.player.vy = 0;
          this.player.onGround = true;
        }
      }

      this.player.mesh.position.set(this.player.x, this.player.y, this.player.z);
      this.player.mesh.rotation.y = this.player.rotY;
      animateCharacter(this.player.mesh, this.elapsed, this.player.moving, false, this.player.boosting ? 1.4 : 1);
    }

    // Highlight nearest rideable vehicle
    for (const v of this.vehicles) {
      if (v.rider) {
        v.mesh.userData.halo.material.opacity = 0;
        continue;
      }
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      v.mesh.userData.halo.material.opacity = (!this.player.riding && d < 5.5) ? 0.85 : 0;
    }

    // Dynamic FOV punch on boost
    const targetFOV = this.player.boosting ? 70 : (this.player.riding ? 62 : 58);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFOV, dt * 6);
    this.camera.updateProjectionMatrix();

    // Update Multiplayer network sync
    if (this.gameMode === 'multiplayer') {
      this.net.sendState({
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        rotY: this.player.rotY,
        speed: this.player.speed,
        riding: !!this.player.riding,
        vehicleType: this.player.riding?.type || null,
        boosting: this.player.boosting,
        moving: this.player.moving,
        carryingPoha: this.carryingPoha
      });
    }
  }

  updateCamera(dt) {
    if (!this.started) {
      // Lush cinematic orbit around Rajwada Palace on the live title screen!
      const ang = this.elapsed * 0.16 + 0.6;
      const r = 46;
      this.camera.position.set(Math.sin(ang) * r, 16 + Math.sin(this.elapsed * 0.35) * 2.5, -16 + Math.cos(ang) * r * 0.72);
      this.camera.lookAt(0, 7.5, -2);
      return;
    }

    const dists = [this.player.riding ? 10.5 : 8.2, this.player.riding ? 15.5 : 12.2, this.player.riding ? 5.6 : 4.8];
    const dist = dists[this.camPreset] || 9;
    const height = 2.6 + Math.sin(this.camPitch) * dist;
    const horiz = Math.cos(this.camPitch) * dist;

    const desiredX = this.player.x + Math.sin(this.camYaw) * horiz;
    const desiredZ = this.player.z + Math.cos(this.camYaw) * horiz;
    const desiredY = Math.max(2.2, this.player.y + height);

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, desiredX, Math.min(1, dt * 8.5));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, desiredY, Math.min(1, dt * 8.5));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, desiredZ, Math.min(1, dt * 8.5));
    this.camera.lookAt(this.player.x, this.player.y + 1.85, this.player.z);
  }

  updateNPCs(dt) {
    const now = Date.now();
    this.npcs.forEach(n => {
      if (n.wander) {
        const dx = n.targetX - n.mesh.position.x;
        const dz = n.targetZ - n.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.8) {
          n.moving = false;
          n.waitTimer -= dt;
          if (n.waitTimer <= 0) {
            n.targetX = n.homeX + (Math.random() - 0.5) * 14;
            n.targetZ = n.homeZ + (Math.random() - 0.5) * 14;
            n.waitTimer = 1.5 + Math.random() * 3;
          }
        } else {
          n.moving = true;
          const spd = 2.3;
          n.mesh.position.x += (dx / dist) * spd * dt;
          n.mesh.position.z += (dz / dist) * spd * dt;
          n.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }
      animateCharacter(n.mesh, this.elapsed, n.moving, false, 0.7);

      // Proximity Indori meme dialogue trigger!
      if (this.started && now - this.lastNpcTalk > 5500) {
        const dp = Math.hypot(n.mesh.position.x - this.player.x, n.mesh.position.z - this.player.z);
        if (dp < 8.5 && now - n.lastSpoke > 18000) {
          this.npcSpeak(n, MEME_DIALOGUES[n.zone] || MEME_DIALOGUES.general);
        }
      }
    });

    // Kachra Gaadi musical jingle & meme bubble when close!
    if (this.started && this.world.kachraTruck) {
      const kPos = this.world.kachraTruck.position;
      const d = Math.hypot(kPos.x - this.player.x, kPos.z - this.player.z);
      if (d < 28) {
        this.sound.playKachraJingle();
        if (now - this.lastKachraBubble > 10000) {
          this.lastKachraBubble = now;
          this.spawnBubble('kachra_truck', 'Swachh Kachra Gaadi', pick(MEME_DIALOGUES.kachra), this.world.kachraTruck, 3.8, 'kachra', 4500);
          this.addChatter('Kachra Gaadi', 'Gaadi wala aaya ghar se kachra nikal!', 'kachra');
        }
      }
    }

    // Current landmark zone toast
    if (this.started) {
      const zone = LANDMARKS.find(l => Math.hypot(l.x - this.player.x, l.z - this.player.z) < 28);
      if (zone && zone.id !== this.lastZone) {
        this.lastZone = zone.id;
        document.getElementById('hud-zone-label').textContent = zone.name;
      }
    }
  }

  updateMissionLogic(dt) {
    if (this.activeBeacon) {
      this.activeBeacon.userData.arrow.rotation.y += dt * 2.2;
      this.activeBeacon.userData.arrow.position.y = 3.8 + Math.sin(this.elapsed * 3.5) * 0.55;
    }
    this.activeProps.forEach(p => {
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = Math.sin(this.elapsed * 3) * 0.18;
    });

    // Story timed objective check
    if (this.missionActive && !this.raceActive) {
      const mission = STORY_MISSIONS[this.currentMissionIdx];
      if (this.missionTimer > 0) {
        this.missionTimer -= dt;
        document.getElementById('hud-mission-badge').textContent = `${Math.max(0, Math.ceil(this.missionTimer))}s`;
        if (this.missionTimer <= 0) {
          this.toast('Time up bhiya! Try again!');
          this.startStoryMission(this.currentMissionIdx);
          return;
        }
      }
      const obj = mission.objectives[this.missionStep];
      if (obj) {
        const d = Math.hypot(obj.x - this.player.x, obj.z - this.player.z);
        if (d < obj.radius) {
          this.sound.playPickup();
          this.cash += 50;
          this.updateCurrencyHUD();
          if (obj.pickupText) this.toast(obj.pickupText);
          if (obj.prop === 'food') this.player.mesh.userData.pohaBox.visible = true;
          this.activeProps.forEach(p => this.scene.remove(p.mesh));
          this.activeProps = [];
          this.missionStep++;
          this.spawnCurrentMissionObjective();
        }
      }
    }

    // Active Race logic (Story Finale OR Multiplayer!)
    if (this.raceActive && this.raceCountdown <= 0) {
      const cp = RACE_CHECKPOINTS[this.raceCheckpoint];
      const d = Math.hypot(cp.x - this.player.x, cp.z - this.player.z);
      if (d < 10.5) {
        this.sound.playPickup();
        this.raceCheckpoint++;
        if (this.raceCheckpoint >= RACE_CHECKPOINTS.length) {
          if (this.raceLap < this.raceTotalLaps) {
            this.raceLap++;
            this.raceCheckpoint = 1;
            this.toast(`LAP ${this.raceLap}/${this.raceTotalLaps}! Full throttle bhiya!`);
          } else {
            this.raceActive = false;
            if (this.gameMode === 'story') {
              this.completeStoryMission(STORY_MISSIONS[this.currentMissionIdx]);
            } else {
              this.net.sendRaceProgress(this.raceCheckpoint, this.raceLap, true);
              this.toast('FINISH! Waiting for final standings!');
            }
            return;
          }
        }
        const nextCp = RACE_CHECKPOINTS[this.raceCheckpoint];
        this.activeBeacon.position.set(nextCp.x, 0, nextCp.z);
        this.updateMissionHUD('ACTIVA STREET RACE', `Next: ${nextCp.label}`, `LAP ${this.raceLap}/${this.raceTotalLaps}`);
        if (this.gameMode === 'multiplayer') {
          this.net.sendRaceProgress(this.raceCheckpoint, this.raceLap, false);
        }
      }

      // Move AI Rivals along ring road checkpoints
      this.aiRacers.forEach(r => {
        if (!r.active) return;
        const target = RACE_CHECKPOINTS[r.checkpoint];
        const dx = target.x - r.x;
        const dz = target.z - r.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 6) {
          r.checkpoint++;
          if (r.checkpoint >= RACE_CHECKPOINTS.length) {
            r.lap++;
            r.checkpoint = 1;
          }
        } else {
          r.x += (dx / dist) * r.speed * dt;
          r.z += (dz / dist) * r.speed * dt;
          r.rotY = Math.atan2(dx, dz);
        }
        r.mesh.position.set(r.x, 0, r.z);
        r.mesh.rotation.y = r.rotY;
      });
    }

    // Multiplayer Poha Battle Logic
    if (this.pohaBattleActive && this.pohaTarget) {
      const d = Math.hypot(this.pohaTarget.x - this.player.x, this.pohaTarget.z - this.player.z);
      if (d < 8) {
        this.sound.playPickup();
        if (!this.carryingPoha) {
          this.carryingPoha = true;
          this.player.mesh.userData.pohaBox.visible = true;
          this.toast('Hot Poha picked up! Deliver fast!');
          this.pickNextPohaSpot('drop');
        } else {
          this.carryingPoha = false;
          this.player.mesh.userData.pohaBox.visible = false;
          this.pohaScore += 1;
          this.cash += 150;
          this.updateCurrencyHUD();
          this.net.sendPohaScore(1);
          this.toast('Delivered! +1 Point • +₹150');
          this.pickNextPohaSpot('pickup');
        }
      }
    }
  }

  updateRemotePlayers(dt) {
    this.remotePlayers.forEach(rp => {
      rp.mesh.position.x = THREE.MathUtils.lerp(rp.mesh.position.x, rp.targetX, Math.min(1, dt * 10));
      rp.mesh.position.y = THREE.MathUtils.lerp(rp.mesh.position.y, rp.targetY, Math.min(1, dt * 10));
      rp.mesh.position.z = THREE.MathUtils.lerp(rp.mesh.position.z, rp.targetZ, Math.min(1, dt * 10));
      rp.mesh.rotation.y = rp.targetRotY;
      rp.vehMesh.visible = !!rp.riding;
      animateCharacter(rp.charMesh, this.elapsed, rp.moving, !!rp.riding, 1);
    });
  }

  updateBubbles() {
    const now = Date.now();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const tmp = new THREE.Vector3();

    this.bubbles = this.bubbles.filter(b => {
      if (now >= b.expiresAt) {
        b.el.remove();
        return false;
      }
      b.anchorObj.getWorldPosition(tmp);
      tmp.y += b.yOffset;
      tmp.project(this.camera);
      if (tmp.z > 1 || tmp.z < -1) {
        b.el.style.opacity = '0';
      } else {
        const sx = (tmp.x * 0.5 + 0.5) * w;
        const sy = (-tmp.y * 0.5 + 0.5) * h;
        b.el.style.opacity = '1';
        b.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
      }
      return true;
    });
  }

  drawMinimap() {
    const ctx = this.minimapCtx;
    const size = this.minimapCanvas.width;
    const half = size / 2;
    const scale = 0.54;
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Dark warm map base
    ctx.fillStyle = '#1f1814';
    ctx.fillRect(0, 0, size, size);

    const toM = (wx, wz) => [half + wx * scale, half + wz * scale];

    // Road lines
    ctx.strokeStyle = '#524943';
    ctx.lineWidth = 6;
    const drawSeg = (x1, z1, x2, z2) => {
      const [a, b] = toM(x1, z1);
      const [c, d] = toM(x2, z2);
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
    };
    drawSeg(-100, -26, 100, -26);
    drawSeg(-100, 86, 100, 86);
    drawSeg(94, -100, 94, 100);
    drawSeg(-94, -100, -94, 100);
    drawSeg(0, -26, 0, 86);

    // Landmarks dots
    LANDMARKS.forEach(l => {
      const [lx, lz] = toM(l.x, l.z);
      ctx.fillStyle = l.color;
      ctx.beginPath(); ctx.arc(lx, lz, 4.2, 0, Math.PI * 2); ctx.fill();
    });

    // Kachra Gaadi live emerald blip
    if (this.world.kachraTruck) {
      const [kx, kz] = toM(this.world.kachraTruck.position.x, this.world.kachraTruck.position.z);
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(kx, kz, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Remote multiplayer players
    this.remotePlayers.forEach(rp => {
      const [rx, rz] = toM(rp.mesh.position.x, rp.mesh.position.z);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(rx, rz, 3.8, 0, Math.PI * 2); ctx.fill();
    });

    // Active Mission Beacon pulsing ring
    if (this.activeBeacon) {
      const [bx, bz] = toM(this.activeBeacon.position.x, this.activeBeacon.position.z);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, bz, 5 + Math.sin(this.elapsed * 6) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player chevron arrow
    const [px, pz] = toM(this.player.x, this.player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-this.player.rotY + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.world.update(dt, this.elapsed);
    if (this.started) {
      this.updatePlayer(dt);
      this.updateMissionLogic(dt);
      this.updateRemotePlayers(dt);
      this.drawMinimap();
    }
    this.updateNPCs(dt);
    this.updateCamera(dt);
    this.updateBubbles();

    this.renderer.render(this.scene, this.camera);
  }
}

new IndoreGame();
