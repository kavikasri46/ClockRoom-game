/* ==========================================================================
   G0233 - CLOCK ROOM
   Procedural Web Audio API Sound Engine (Zero External Dependencies)
   ========================================================================== */

(function (global) {
  'use strict';

  class ClockRoomAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambienceGain = null;
      this.sfxGain = null;

      this.settings = {
        masterVolume: 0.75,
        ambienceVolume: 0.65,
        sfxVolume: 0.85,
        muted: false
      };

      this.ambienceActive = false;
      this.ambienceNodes = [];
      this.tickTimer = null;
      this.heartbeatTimer = null;
      this.footstepTimer = null;
      this.tickToggle = false;
      this.currentThreat = 0; // 0 to 100
      this.inGameplay = false;
      this.paused = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      return true;
    }

    applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const master = this.settings.muted ? 0 : this.settings.masterVolume;
      this.masterGain.gain.setTargetAtTime(master, now, 0.04);
      this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
    }

    setSettings(partial) {
      Object.assign(this.settings, partial);
      this.applyVolumes();
    }

    getSettings() {
      return { ...this.settings };
    }

    startAmbience() {
      if (!this.init() || this.ambienceActive) return;
      this.ambienceActive = true;

      const now = this.ctx.currentTime;

      // Low ominous drone (two detuned low oscillators through a warm lowpass filter)
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(170, now);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.001, now);
      droneGain.gain.exponentialRampToValueAtTime(0.18, now + 2.0);

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(46.2, now);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(47.1, now);

      // Slow LFO modulating filter cutoff for breathing tension
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(55, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(this.ambienceGain);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      // Wind / room tone noise bed
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(280, now);
      noiseFilter.Q.setValueAtTime(1.4, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.05, now);

      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ambienceGain);
      whiteNoise.start(now);

      this.ambienceNodes = [osc1, osc2, lfo, whiteNoise, droneGain, noiseGain];
    }

    stopAmbience() {
      if (!this.ambienceActive) return;
      this.ambienceActive = false;
      this.ambienceNodes.forEach((node) => {
        try {
          if (typeof node.stop === 'function') node.stop();
          node.disconnect();
        } catch (_) {}
      });
      this.ambienceNodes = [];

  global.ClockRoomAudio = new ClockRoomAudio();
})(window);
