/* ==========================================================================
   LEASIN9 — PROCEDURAL WEB AUDIO SYNESTHETIC ENGINE
   Polyphonic Warm FM Glass/Pad Synthesizer + Stereo Dub Delay + Tactile Ticks
   ========================================================================== */

export class SynestheticAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this.droneGain = null;
    this.enabled = false;
    this.waveData = new Uint8Array(256);
    this._arpTimer = null;
    this.arpActive = false;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master limiter / gain
    const master = ctx.createGain();
    master.gain.value = 0.72;

    // Analyser for dual oscilloscopes
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.84;
    this.waveData = new Uint8Array(analyser.frequencyBinCount);

    // Stereo Ping-Pong Ambient Space Delay
    const delayL = ctx.createDelay(2.0);
    const delayR = ctx.createDelay(2.0);
    delayL.delayTime.value = 0.36;
    delayR.delayTime.value = 0.54;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.38;
    fbR.gain.value = 0.36;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2100;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.34;

    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayFilter);
    delayFilter.connect(delayL);

    delayL.connect(wetGain);
    delayR.connect(wetGain);
    wetGain.connect(master);

    this.fxInput = delayL;
    this.masterBus = ctx.createGain();
    this.masterBus.gain.value = 1.0;
    this.masterBus.connect(master);
    this.masterBus.connect(this.fxInput);

    master.connect(analyser);
    analyser.connect(ctx.destination);

    this.master = master;
    this.analyser = analyser;

    // Subtle Warm Sub-Harmonic Ambient Drone (D2 + A2)
    this._setupAmbientDrone();
  }

  _setupAmbientDrone() {
    const ctx = this.ctx;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.0;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.8;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = 73.42;  // D2
    osc2.frequency.value = 110.00; // A2

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(this.masterBus);

    osc1.start();
    osc2.start();
    this.droneGain = droneGain;
    this.droneFilter = filter;
  }

  async toggle(forceState) {
    this._ensureContext();
    if (!this.ctx) return false;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const next = typeof forceState === 'boolean' ? forceState : !this.enabled;
    this.enabled = next;

    const now = this.ctx.currentTime;
    this.droneGain.gain.cancelScheduledValues(now);
    this.droneGain.gain.setTargetAtTime(next ? 0.075 : 0.0, now, 0.35);

    if (next) {
      this.playChordSwell();
    }
    return this.enabled;
  }

  modulateDrone(normVal) {
    if (!this.ctx || !this.enabled || !this.droneFilter) return;
    const freq = 180 + Math.max(0, Math.min(1, normVal)) * 460;
    this.droneFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.12);
  }

  // Tactile Teenage-Engineering-style micro click on UI controls
  playTick(pitch = 920) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.028);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  // Polyphonic Warm FM Bell / Harmonic Voice (Auto-unlocks audio when user plays keys!)
  async playHarmonicNote(freq = 220, velocity = 0.22) {
    this._ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = true;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Carrier + Soft Harmonic Modulator (2:1 ratio warm glass timbre)
    const carrier = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(freq, now);

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, now);

    modGain.gain.setValueAtTime(freq * 0.85, now);
    modGain.gain.exponentialRampToValueAtTime(1.0, now + 0.65);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.8, now + 1.6);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(velocity, now + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0005, now + 2.1);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    carrier.connect(filter);
    subOsc.connect(filter);
    filter.connect(amp);
    amp.connect(this.masterBus);

    carrier.start(now);
    subOsc.start(now);
    mod.start(now);

    carrier.stop(now + 2.2);
    subOsc.stop(now + 2.2);
    mod.stop(now + 2.2);
  }

  playChordSwell() {
    if (!this.ctx) return;
    [146.83, 220.0, 261.63, 329.63].forEach((f, idx) => {
      setTimeout(() => {
        if (this.enabled) this.playHarmonicNote(f, 0.09);
      }, idx * 55);
    });
  }

  getWaveform() {
    if (this.analyser && this.enabled) {
      this.analyser.getByteTimeDomainData(this.waveData);
      return this.waveData;
    }
    return null;
  }
}
