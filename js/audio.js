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
    }

    setGameplayState(active, paused = false) {
      this.inGameplay = active;
      this.paused = paused;
      if (!active || paused) {
        this.clearGameplayLoops();
      } else {
        this.startAmbience();
        this.scheduleTick();
        this.scheduleHeartbeat();
        this.scheduleFootstep();
      }
    }

    setThreat(threatPercent) {
      this.currentThreat = Math.max(0, Math.min(100, threatPercent));
    }

    clearGameplayLoops() {
      if (this.tickTimer) {
        clearTimeout(this.tickTimer);
        this.tickTimer = null;
      }
      if (this.heartbeatTimer) {
        clearTimeout(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.footstepTimer) {
        clearTimeout(this.footstepTimer);
        this.footstepTimer = null;
      }
    }

    scheduleTick() {
      if (!this.inGameplay || this.paused) return;
      // Clock ticks slightly faster and crisper as threat rises
      const interval = Math.max(480, 1000 - this.currentThreat * 4.5);
      this.tickTimer = setTimeout(() => {
        if (this.inGameplay && !this.paused) {
          this.playClockTick(this.tickToggle);
          this.tickToggle = !this.tickToggle;
          this.scheduleTick();
        }
      }, interval);
    }

    scheduleHeartbeat() {
      if (!this.inGameplay || this.paused) return;
      const interval = Math.max(460, 1450 - this.currentThreat * 9.5);
      this.heartbeatTimer = setTimeout(() => {
        if (this.inGameplay && !this.paused) {
          if (this.currentThreat >= 35) {
            const intensity = Math.min(1, (this.currentThreat - 30) / 70);
            this.playHeartbeat(intensity);
          }
          this.scheduleHeartbeat();
        }
      }, interval);
    }

    scheduleFootstep() {
      if (!this.inGameplay || this.paused) return;
      const baseDelay = Math.max(1600, 6500 - this.currentThreat * 46);
      const jitter = Math.random() * 900;
      this.footstepTimer = setTimeout(() => {
        if (this.inGameplay && !this.paused) {
          if (this.currentThreat >= 22) {
            const proximity = Math.min(1, this.currentThreat / 100);
            this.playCreakFootstep(proximity);
          }
          this.scheduleFootstep();
        }
      }, baseDelay + jitter);
    }

    playClockTick(isTock) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isTock ? 760 : 980, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isTock ? 1100 : 1450, now);
      filter.Q.setValueAtTime(2.5, now);

      const vol = 0.14 + (this.currentThreat / 100) * 0.12;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.06);
    }

    playHeartbeat(intensity = 0.6) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;

      const beat = (offset, peakFreq, amp) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(peakFreq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(amp * (0.35 + intensity * 0.65), now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      };

      beat(0, 68, 0.42);
      beat(0.19, 56, 0.28);
    }

    playCreakFootstep(proximity = 0.5) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;

      // Low thud
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(85, now);
      thud.frequency.exponentialRampToValueAtTime(32, now + 0.18);

      thudGain.gain.setValueAtTime(0.08 + proximity * 0.22, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      thud.connect(thudGain);
      thudGain.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.21);

      // Subtle wood floorboard creak
      const creak = this.ctx.createOscillator();
      const creakGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      creak.type = 'sawtooth';
      const base = 180 + Math.random() * 80;
      creak.frequency.setValueAtTime(base, now + 0.03);
      creak.frequency.linearRampToValueAtTime(base * 0.72, now + 0.26);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now + 0.03);
      filter.Q.setValueAtTime(5, now + 0.03);

      creakGain.gain.setValueAtTime(0.001, now + 0.03);
      creakGain.gain.linearRampToValueAtTime(0.03 + proximity * 0.07, now + 0.09);
      creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      creak.connect(filter);
      filter.connect(creakGain);
      creakGain.connect(this.sfxGain);
      creak.start(now + 0.03);
      creak.stop(now + 0.3);
    }

    playUiClick() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playGearStep() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    playClueFound() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 493.88, 587.33]; // G4, B4, D5 eerie chime
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.13, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.48);
      });
    }

    playWrongToll() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      // Discordant metallic bell toll
      [146.83, 155.56, 293.66].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.9);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);

        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 1.0);
      });
    }

    playSealUnlock() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.16, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.6);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.65);
      });
    }

    playVictorySwell() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const chord = [220, 277.18, 329.63, 440, 554.37];
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.1);
        gain.gain.setValueAtTime(0.001, now + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.14, now + i * 0.1 + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.1);
        osc.stop(now + 2.25);
      });
    }

    playGameOverSting() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [110, 116.54, 233.08, 311.13].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.4, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 1.3);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now);
        filter.frequency.exponentialRampToValueAtTime(180, now + 1.25);

        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 1.4);
      });
    }
  }

  global.ClockRoomAudio = new ClockRoomAudio();
})(window);
