// Synthesized Web Audio sound engine for Indore Nagariya (no external MP3s!)
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.voiceEnabled = false;
    this.lastJingle = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.initEngineSound();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  initEngineSound() {
    if (!this.ctx || this.engineOsc) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 60;
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.engineOsc = osc;
    this.engineGain = gain;
  }

  updateEngine(speedRatio, riding, boosting) {
    if (!this.engineOsc || !this.engineGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.muted || !riding) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = 58 + Math.min(1.3, Math.abs(speedRatio)) * 95 + (boosting ? 42 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    const vol = 0.028 + Math.min(1, Math.abs(speedRatio)) * 0.045 + (boosting ? 0.02 : 0);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  playHorn() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Iconic dual-tone Activa / scooter "pee-pee!"
    [0, 0.16].forEach((offset) => {
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o1.type = 'square';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(510, now + offset);
      o2.frequency.setValueAtTime(640, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.065, now + offset + 0.02);
      g.gain.linearRampToValueAtTime(0.001, now + offset + 0.12);
      o1.connect(g);
      o2.connect(g);
      g.connect(this.ctx.destination);
      o1.start(now + offset);
      o2.start(now + offset);
      o1.stop(now + offset + 0.13);
      o2.stop(now + offset + 0.13);
    });
  }

  playPickup() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.08, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + i * 0.06);
      o.stop(now + i * 0.06 + 0.24);
    });
  }

  playJump() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(190, now);
    o.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + 0.15);
  }

  playKachraJingle() {
    if (this.muted || !this.ctx) return;
    const nowMs = Date.now();
    if (nowMs - this.lastJingle < 9000) return;
    this.lastJingle = nowMs;
    const now = this.ctx.currentTime;
    // Playful upbeat melody inspired by Indore Swachh truck chime
    const notes = [392, 440, 523.25, 440, 523.25, 659.25, 587.33];
    notes.forEach((n, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(n, now + i * 0.15);
      g.gain.setValueAtTime(0.035, now + i * 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.14);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + i * 0.15);
      o.stop(now + i * 0.15 + 0.15);
    });
  }

  playBeep(high = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(high ? 880 : 440, now);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (high ? 0.35 : 0.18));
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + (high ? 0.38 : 0.2));
  }

  playMissionComplete() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.09, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.55);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + i * 0.08);
      o.stop(now + i * 0.08 + 0.58);
    });
  }

  speak(text) {
    if (this.muted || !this.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 1.08;
      u.pitch = 1.05;
      u.volume = 0.7;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }
}
