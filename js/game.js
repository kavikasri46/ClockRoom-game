/* ==========================================================================
   G0233 - CLOCK ROOM
   Core Game State Machine, Save System, Threat Loop & UI Controller
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'clockroom_g0233_save_v1';

  const DEFAULT_SAVE = {
    unlockedLevel: 1,
    currentLevel: 1,
    completedLevels: {},
    totalMistakesRun: 0,
    totalTimeRun: 0,
    settings: {
      masterVolume: 75,
      ambienceVolume: 65,
      sfxVolume: 85,
      muted: false,
      cameraShake: true,
      reducedFlicker: false,
      allowHints: true
    }
  };

  class ClockRoomGame {
    constructor() {
      this.audio = global.ClockRoomAudio;
      this.levels = global.ClockRoomLevels;
      this.saveData = this.loadSave();

      this.currentScreenId = 'screen-loading';
      this.returnScreenId = 'screen-menu';
      this.paused = false;

      // Active Level Runtime State
      this.activeLevel = null;
      this.stageIndex = 0;
      this.threat = 0;
      this.elapsedSeconds = 0;
      this.mistakes = 0;
      this.discoveredHotspots = new Set();
      this.triggeredWhispers = new Set();
      this.lastFrameTime = 0;
      this.gameLoopId = null;
      this.whisperTimeout = null;
      this.introToastTimeout = null;

      // Components
      this.roomRenderer = null;
      this.clockWidget = null;
      this.menuBgAnimId = null;

      this.cacheDom();
      this.initComponents();
      this.applySettingsToUI();
      this.bindUIEvents();
      this.startLoadingSequence();
    }

    cacheDom() {
      this.shell = document.getElementById('game-shell');
      this.dangerVignette = document.getElementById('danger-vignette');

      // Loading
      this.loadingFill = document.getElementById('loading-bar-fill');
      this.loadingStatus = document.getElementById('loading-status');

      // Menu
      this.menuBgCanvas = document.getElementById('menu-bg-canvas');
      this.btnContinue = document.getElementById('btn-continue-game');
      this.continueSublabel = document.getElementById('continue-sublabel');
      this.btnMenuMute = document.getElementById('btn-menu-mute');
      this.levelCardsContainer = document.getElementById('level-cards-container');

      // Settings
      this.sliderMaster = document.getElementById('slider-master');
      this.sliderAmbience = document.getElementById('slider-ambience');
      this.sliderSfx = document.getElementById('slider-sfx');
      this.valMaster = document.getElementById('val-master');
      this.valAmbience = document.getElementById('val-ambience');
      this.valSfx = document.getElementById('val-sfx');
      this.chkMute = document.getElementById('chk-mute');
      this.chkShake = document.getElementById('chk-shake');
      this.chkReducedFlicker = document.getElementById('chk-reduced-flicker');
      this.chkHints = document.getElementById('chk-hints');
      this.resetMsg = document.getElementById('reset-confirm-msg');

      // Gameplay HUD
      this.hudLevelCode = document.getElementById('hud-level-code');
      this.hudLevelTitle = document.getElementById('hud-level-title');
      this.hudRoomName = document.getElementById('hud-room-name');
      this.threatBox = document.getElementById('threat-box');
      this.threatLabel = document.getElementById('threat-label');
      this.threatPercent = document.getElementById('threat-percent');
      this.threatBarFill = document.getElementById('threat-bar-fill');
      this.hudSeals = document.getElementById('hud-seals');
      this.hudTimer = document.getElementById('hud-timer');
      this.btnHudMute = document.getElementById('btn-hud-mute');

      // Room & Inspect
      this.roomCanvas = document.getElementById('room-canvas');
      this.whisperBanner = document.getElementById('whisper-banner');
      this.roomIntroToast = document.getElementById('room-intro-toast');
      this.roomIntroText = document.getElementById('room-intro-text');
      this.inspectCard = document.getElementById('inspect-card');
      this.inspectTitle = document.getElementById('inspect-title');
      this.inspectBody = document.getElementById('inspect-body');
      this.cluesCounter = document.getElementById('clues-found-counter');

      // Clock & Journal
      this.clockCanvas = document.getElementById('clock-canvas');
      this.stageObjectiveLabel = document.getElementById('stage-objective-label');
      this.digitalReadout = document.getElementById('clock-digital-readout');
      this.clockFeedback = document.getElementById('clock-feedback');
      this.clueJournalList = document.getElementById('clue-journal-list');
      this.btnWhisperHint = document.getElementById('btn-whisper-hint');
      this.hintDisplay = document.getElementById('hint-display');

      // Overlays & End Screens
      this.overlayPause = document.getElementById('overlay-pause');
      this.clearEyebrow = document.getElementById('clear-eyebrow');
      this.clearTitle = document.getElementById('clear-title');
      this.clearMessage = document.getElementById('clear-message');
      this.clearTime = document.getElementById('clear-time');
      this.clearThreat = document.getElementById('clear-threat');
      this.clearMistakes = document.getElementById('clear-mistakes');
      this.victoryTotalTime = document.getElementById('victory-total-time');
      this.victoryTotalMistakes = document.getElementById('victory-total-mistakes');
      this.gameoverReason = document.getElementById('gameover-reason');
    }

    initComponents() {
      this.roomRenderer = new global.RoomRenderer(this.roomCanvas, (hotspot) => {
        this.onHotspotInspected(hotspot);
      });

      this.clockWidget = new global.ClockWidget(this.clockCanvas, (h, m, formatted) => {
        this.digitalReadout.textContent = formatted;
      });
    }

    /* ======================================================================
       SAVE & SETTINGS
       ====================================================================== */
    loadSave() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
        const parsed = JSON.parse(raw);
        return {
          ...JSON.parse(JSON.stringify(DEFAULT_SAVE)),
          ...parsed,
          settings: {
            ...DEFAULT_SAVE.settings,
            ...(parsed.settings || {})
          }
        };
      } catch (_) {
        return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      }
    }

    persistSave() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (_) {}
      this.refreshMenuButtons();
    }

    applySettingsToUI() {
      const s = this.saveData.settings;
      this.sliderMaster.value = s.masterVolume;
      this.sliderAmbience.value = s.ambienceVolume;
      this.sliderSfx.value = s.sfxVolume;
      this.valMaster.textContent = `${s.masterVolume}%`;
      this.valAmbience.textContent = `${s.ambienceVolume}%`;
      this.valSfx.textContent = `${s.sfxVolume}%`;
      this.chkMute.checked = s.muted;
      this.chkShake.checked = s.cameraShake;
      this.chkReducedFlicker.checked = s.reducedFlicker;
      this.chkHints.checked = s.allowHints;

      this.audio.setSettings({
        masterVolume: s.masterVolume / 100,
        ambienceVolume: s.ambienceVolume / 100,
        sfxVolume: s.sfxVolume / 100,
        muted: s.muted
      });

      this.shell.classList.toggle('reduced-flicker', s.reducedFlicker);
      this.roomRenderer.setState({ reducedFlicker: s.reducedFlicker });
      this.btnWhisperHint.classList.toggle('hidden', !s.allowHints);

      const muteIcon = s.muted ? 'ðŸ”‡' : 'ðŸ”Š';
      this.btnHudMute.textContent = muteIcon;
      this.btnMenuMute.textContent = s.muted ? 'ðŸ”‡ Sound: Muted' : 'ðŸ”Š Sound: On';
    }

    /* ======================================================================
       SCREEN ROUTING & MENU BACKGROUND
       ====================================================================== */
    startLoadingSequence() {
      const steps = [
        { pct: 25, text: 'Polishing brass gears...' },
        { pct: 55, text: 'Lighting the oil lantern...' },
        { pct: 85, text: 'Awakening the Clock Room...' },
        { pct: 100, text: 'Ready.' }
      ];

      let i = 0;
      const timer = setInterval(() => {
        const step = steps[i];
        if (!step) {
          clearInterval(timer);
          this.refreshMenuButtons();
          this.showScreen('screen-menu');
          this.startMenuBackground();
          return;
        }
        this.loadingFill.style.width = `${step.pct}%`;
        this.loadingStatus.textContent = step.text;
        i++;
      }, 240);
    }

    showScreen(screenId) {
      document.querySelectorAll('.screen').forEach((el) => {
        el.classList.remove('active');
      });
      const target = document.getElementById(screenId);
      if (target) {
        target.classList.add('active');
        this.currentScreenId = screenId;
      }

      if (screenId === 'screen-levels') {
        this.renderLevelSelectCards();
      }
      if (screenId === 'screen-menu') {
        this.refreshMenuButtons();
      }
    }

    refreshMenuButtons() {
      const hasProgress =
        this.saveData.unlockedLevel > 1 ||
        Object.keys(this.saveData.completedLevels).length > 0;

      this.btnContinue.disabled = !hasProgress;
      if (hasProgress) {
        const lvl = Math.min(4, this.saveData.currentLevel || this.saveData.unlockedLevel);
        this.continueSublabel.textContent = `(Level ${lvl})`;
      } else {
        this.continueSublabel.textContent = '(No saved progress)';
      }
    }

    startMenuBackground() {
      if (this.menuBgAnimId) return;
      const canvas = this.menuBgCanvas;
      const ctx = canvas.getContext('2d');
      let t = 0;

      const resize = () => {
        canvas.width = global.innerWidth;
        canvas.height = global.innerHeight;
      };
      resize();
      global.addEventListener('resize', resize);

      const motes = Array.from({ length: 36 }, () => ({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        r: 1 + Math.random() * 2.2,
        vy: -0.25 - Math.random() * 0.4,
        alpha: 0.15 + Math.random() * 0.35
      }));

      const renderBg = () => {
        if (this.currentScreenId !== 'screen-menu') {
          this.menuBgAnimId = requestAnimationFrame(renderBg);
          return;
        }
        t += 0.008;
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);

        // Faint rotating background clock ring
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(t * 0.25);
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(W, H) * 0.38, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (Math.min(W, H) * 0.35), Math.sin(a) * (Math.min(W, H) * 0.35));
          ctx.lineTo(Math.cos(a) * (Math.min(W, H) * 0.38), Math.sin(a) * (Math.min(W, H) * 0.38));
          ctx.stroke();
        }
        ctx.restore();

        for (const m of motes) {
          m.y += m.vy;
          if (m.y < 0) {
            m.y = H;
            m.x = Math.random() * W;
          }

  }
})(window);
