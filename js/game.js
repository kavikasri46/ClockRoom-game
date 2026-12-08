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

      const muteIcon = s.muted ? '🔇' : '🔊';
      this.btnHudMute.textContent = muteIcon;
      this.btnMenuMute.textContent = s.muted ? '🔇 Sound: Muted' : '🔊 Sound: On';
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
          ctx.fillStyle = `rgba(231, 198, 117, ${m.alpha})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        this.menuBgAnimId = requestAnimationFrame(renderBg);
      };
      this.menuBgAnimId = requestAnimationFrame(renderBg);
    }

    /* ======================================================================
       UI EVENT BINDINGS
       ====================================================================== */
    bindUIEvents() {
      const clickSfx = () => this.audio.playUiClick();

      // Main Menu
      document.getElementById('btn-new-game').addEventListener('click', () => {
        clickSfx();
        this.audio.startAmbience();
        this.saveData.totalMistakesRun = 0;
        this.saveData.totalTimeRun = 0;
        this.saveData.currentLevel = 1;
        this.persistSave();
        this.showScreen('screen-story');
      });

      this.btnContinue.addEventListener('click', () => {
        clickSfx();
        this.audio.startAmbience();
        const lvl = Math.min(4, this.saveData.currentLevel || this.saveData.unlockedLevel);
        this.startLevel(lvl);
      });

      document.getElementById('btn-level-select').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-levels');
      });

      document.getElementById('btn-how-to-play').addEventListener('click', () => {
        clickSfx();
        this.returnScreenId = 'screen-menu';
        this.showScreen('screen-howto');
      });

      document.getElementById('btn-settings').addEventListener('click', () => {
        clickSfx();
        this.returnScreenId = 'screen-menu';
        this.showScreen('screen-settings');
      });

      document.getElementById('btn-credits').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-credits');
      });

      this.btnMenuMute.addEventListener('click', () => {
        this.toggleMute();
        clickSfx();
      });

      // Story
      document.getElementById('btn-story-back').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });
      document.getElementById('btn-story-begin').addEventListener('click', () => {
        clickSfx();
        this.startLevel(1);
      });

      // How to Play
      document.getElementById('btn-howto-back').addEventListener('click', () => {
        clickSfx();
        if (this.returnScreenId === 'screen-game') {
          this.showScreen('screen-game');
          this.overlayPause.classList.remove('hidden');
        } else {
          this.showScreen('screen-menu');
        }
      });

      // Level Select
      document.getElementById('btn-levels-back').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });

      // Credits
      document.getElementById('btn-credits-back').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });

      // Settings Controls
      const bindSlider = (slider, key, labelEl) => {
        slider.addEventListener('input', () => {
          const val = Number(slider.value);
          this.saveData.settings[key] = val;
          labelEl.textContent = `${val}%`;
          this.applySettingsToUI();
          this.persistSave();
        });
      };
      bindSlider(this.sliderMaster, 'masterVolume', this.valMaster);
      bindSlider(this.sliderAmbience, 'ambienceVolume', this.valAmbience);
      bindSlider(this.sliderSfx, 'sfxVolume', this.valSfx);

      this.chkMute.addEventListener('change', () => {
        this.saveData.settings.muted = this.chkMute.checked;
        this.applySettingsToUI();
        this.persistSave();
      });

      this.chkShake.addEventListener('change', () => {
        this.saveData.settings.cameraShake = this.chkShake.checked;
        this.persistSave();
      });

      this.chkReducedFlicker.addEventListener('change', () => {
        this.saveData.settings.reducedFlicker = this.chkReducedFlicker.checked;
        this.applySettingsToUI();
        this.persistSave();
      });

      this.chkHints.addEventListener('change', () => {
        this.saveData.settings.allowHints = this.chkHints.checked;
        this.applySettingsToUI();
        this.persistSave();
      });

      document.getElementById('btn-settings-test-sfx').addEventListener('click', () => {
        this.audio.playSealUnlock();
      });

      document.getElementById('btn-reset-progress').addEventListener('click', () => {
        clickSfx();
        const preservedSettings = { ...this.saveData.settings };
        this.saveData = JSON.parse(JSON.stringify(DEFAULT_SAVE));
        this.saveData.settings = preservedSettings;
        this.persistSave();
        this.resetMsg.textContent = 'Progress reset to Level 1.';
        setTimeout(() => {
          this.resetMsg.textContent = '';
        }, 2500);
      });

      document.getElementById('btn-settings-back').addEventListener('click', () => {
        clickSfx();
        if (this.returnScreenId === 'screen-game') {
          this.showScreen('screen-game');
          this.overlayPause.classList.remove('hidden');
        } else {
          this.showScreen('screen-menu');
        }
      });

      // Gameplay Controls
      document.getElementById('btn-hud-mute').addEventListener('click', () => {
        this.toggleMute();
      });
      document.getElementById('btn-hud-pause').addEventListener('click', () => {
        clickSfx();
        this.pauseGame();
      });
      document.getElementById('btn-close-inspect').addEventListener('click', () => {
        clickSfx();
        this.inspectCard.classList.add('hidden');
      });

      // Clock Adjustment Buttons
      document.getElementById('btn-hour-minus').addEventListener('click', () => {
        this.clockWidget.adjustHour(-1);
      });
      document.getElementById('btn-hour-plus').addEventListener('click', () => {
        this.clockWidget.adjustHour(1);
      });
      document.getElementById('btn-min-minus').addEventListener('click', () => {
        this.clockWidget.adjustMinute(-5);
      });
      document.getElementById('btn-min-plus').addEventListener('click', () => {
        this.clockWidget.adjustMinute(5);
      });

      document.getElementById('btn-submit-time').addEventListener('click', () => {
        this.submitClockTime();
      });

      this.btnWhisperHint.addEventListener('click', () => {
        clickSfx();
        this.showCurrentHint();
      });

      // Pause Overlay Buttons
      document.getElementById('btn-pause-resume').addEventListener('click', () => {
        clickSfx();
        this.resumeGame();
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        clickSfx();
        this.overlayPause.classList.add('hidden');
        this.startLevel(this.activeLevel.id);
      });
      document.getElementById('btn-pause-settings').addEventListener('click', () => {
        clickSfx();
        this.overlayPause.classList.add('hidden');
        this.returnScreenId = 'screen-game';
        this.showScreen('screen-settings');
      });
      document.getElementById('btn-pause-howto').addEventListener('click', () => {
        clickSfx();
        this.overlayPause.classList.add('hidden');
        this.returnScreenId = 'screen-game';
        this.showScreen('screen-howto');
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        clickSfx();
        this.exitGameplayToScreen('screen-menu');
      });

      // Level Clear Buttons
      document.getElementById('btn-clear-menu').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });
      document.getElementById('btn-clear-next').addEventListener('click', () => {
        clickSfx();
        const nextId = Math.min(4, this.activeLevel.id + 1);
        this.startLevel(nextId);
      });

      // Victory Buttons
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        clickSfx();
        this.saveData.totalMistakesRun = 0;
        this.saveData.totalTimeRun = 0;
        this.persistSave();
        this.startLevel(1);
      });
      document.getElementById('btn-victory-credits').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-credits');
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });

      // Game Over Buttons
      document.getElementById('btn-gameover-retry').addEventListener('click', () => {
        clickSfx();
        this.startLevel(this.activeLevel ? this.activeLevel.id : 1);
      });
      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-levels');
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        clickSfx();
        this.showScreen('screen-menu');
      });

      // Escape key to pause / resume
      global.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.currentScreenId === 'screen-game') {
          if (!this.inspectCard.classList.contains('hidden')) {
            this.inspectCard.classList.add('hidden');
            return;
          }
          if (this.paused) this.resumeGame();
          else this.pauseGame();
        }
      });
    }

    toggleMute() {
      this.saveData.settings.muted = !this.saveData.settings.muted;
      this.applySettingsToUI();
      this.persistSave();
    }

    renderLevelSelectCards() {
      this.levelCardsContainer.innerHTML = '';
      for (const lvl of this.levels) {
        const unlocked = lvl.id <= this.saveData.unlockedLevel;
        const record = this.saveData.completedLevels[lvl.id];

        const card = document.createElement('article');
        card.className = `level-card ${unlocked ? '' : 'locked'}`;

        const statusClass = record ? 'cleared' : unlocked ? '' : 'locked';
        const statusText = record ? '✓ ESCAPED' : unlocked ? 'UNLOCKED' : 'LOCKED';
        const bestText = record ? `Best: ${this.formatDuration(record.bestTime)}` : `${lvl.stages.length} Clock Seal${lvl.stages.length > 1 ? 's' : ''}`;

        card.innerHTML = `
          <div>
            <div class="level-card-top">
              <span>${lvl.code}</span>
              <span class="level-status-pill ${statusClass}">${statusText}</span>
            </div>
            <h3>${lvl.title}</h3>
            <p>${lvl.subtitle}</p>
          </div>
          <div>
            <div class="level-meta">${bestText}</div>
            <div style="margin-top:10px;">
              <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" style="width:100%;" ${unlocked ? '' : 'disabled'}>
                ${unlocked ? (record ? 'Replay Chamber' : 'Enter Chamber') : '🔒 Locked'}
              </button>
            </div>
          </div>
        `;

        if (unlocked) {
          card.querySelector('button').addEventListener('click', () => {
            this.audio.playUiClick();
            this.audio.startAmbience();
            this.startLevel(lvl.id);
          });
        }
        this.levelCardsContainer.appendChild(card);
      }
    }

    /* ======================================================================
       GAMEPLAY LIFECYCLE
       ====================================================================== */
    startLevel(levelId) {
      const level = this.levels.find((l) => l.id === levelId) || this.levels[0];
      this.activeLevel = level;
      this.stageIndex = 0;
      this.threat = 0;
      this.elapsedSeconds = 0;
      this.mistakes = 0;
      this.paused = false;
      this.discoveredHotspots.clear();
      this.triggeredWhispers.clear();

      this.saveData.currentLevel = level.id;
      this.persistSave();

      // UI Reset
      this.overlayPause.classList.add('hidden');
      this.inspectCard.classList.add('hidden');
      this.hintDisplay.classList.add('hidden');
      this.hintDisplay.textContent = '';
      this.clockFeedback.textContent = '';
      this.clockFeedback.className = 'clock-feedback';
      this.dangerVignette.style.opacity = '0';

      this.hudLevelCode.textContent = level.code;
      this.hudLevelTitle.textContent = level.title;
      this.hudRoomName.textContent = level.roomName;
      this.cluesCounter.textContent = `Clues: 0 / ${level.hotspots.length}`;

      this.clueJournalList.innerHTML =
        '<li class="clue-empty">Inspect glowing objects in the dark room to record clues...</li>';

      // Seals
      this.renderSealDots();
      this.updateStageObjective();

      // Clock & Room Setup
      this.clockWidget.setTime(level.initialClock.hour, level.initialClock.minute, true);
      this.digitalReadout.textContent = this.clockWidget.getFormattedTime();
      this.roomRenderer.setLevel(level);
      this.roomRenderer.setState({
        threat: 0,
        unlockedSeals: 0,
        reducedFlicker: this.saveData.settings.reducedFlicker
      });

      this.showScreen('screen-game');
      this.roomRenderer.start();
      this.clockWidget.start();

      // Intro Toast
      this.showRoomIntroToast(level.introText);

      // Audio Gameplay Loops
      this.audio.setThreat(0);
      this.audio.setGameplayState(true, false);

      this.updateThreatUI();
      this.startGameLoop();
    }

    renderSealDots() {
      this.hudSeals.innerHTML = '';
      for (let i = 0; i < this.activeLevel.stages.length; i++) {
        const dot = document.createElement('span');
        dot.className = `seal-dot ${i < this.stageIndex ? 'unlocked' : ''}`;
        dot.title = `Seal ${i + 1}`;
        this.hudSeals.appendChild(dot);
      }
    }

    updateStageObjective() {
      const stage = this.activeLevel.stages[this.stageIndex];
      this.stageObjectiveLabel.textContent = stage ? stage.label : 'Escape!';
    }

    showRoomIntroToast(text) {
      this.roomIntroText.textContent = text;
      this.roomIntroToast.classList.remove('hidden');
      clearTimeout(this.introToastTimeout);
      this.introToastTimeout = setTimeout(() => {
        this.roomIntroToast.classList.add('hidden');
      }, 6500);
    }

    showWhisperBanner(text) {
      this.whisperBanner.textContent = text;
      this.whisperBanner.classList.remove('hidden');
      clearTimeout(this.whisperTimeout);
      this.whisperTimeout = setTimeout(() => {
        this.whisperBanner.classList.add('hidden');
      }, 4200);
    }

    startGameLoop() {
      this.stopGameLoop();
      this.lastFrameTime = performance.now();

      const step = (now) => {
        const dt = Math.min(0.25, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;

        if (this.currentScreenId === 'screen-game' && !this.paused && this.activeLevel) {
          this.elapsedSeconds += dt;
          this.hudTimer.textContent = this.formatDuration(this.elapsedSeconds);

          // Advance Unseen Threat
          const prevThreat = this.threat;
          this.threat = Math.min(100, this.threat + this.activeLevel.threatRate * dt);
          this.audio.setThreat(this.threat);
          this.roomRenderer.setState({ threat: this.threat });
          this.updateThreatUI();

          // Check Whisper Thresholds
          for (const w of this.activeLevel.whispers) {
            if (prevThreat < w.at && this.threat >= w.at && !this.triggeredWhispers.has(w.at)) {
              this.triggeredWhispers.add(w.at);
              this.showWhisperBanner(w.text);
              if (w.at >= 60) this.triggerShake('light');
            }
          }

          if (this.threat >= 100) {
            this.triggerGameOver(
              `${this.activeLevel.threatName} reached you in ${this.activeLevel.roomName}. The clock tolls your final hour.`
            );
            return;
          }
        }

        this.gameLoopId = requestAnimationFrame(step);
      };

      this.gameLoopId = requestAnimationFrame(step);
    }

    stopGameLoop() {
      if (this.gameLoopId) {
        cancelAnimationFrame(this.gameLoopId);
        this.gameLoopId = null;
      }
    }

    updateThreatUI() {
      const pct = Math.round(this.threat);
      this.threatPercent.textContent = `${pct}%`;
      this.threatBarFill.style.width = `${this.threat}%`;

      let status = 'DISTANT';
      if (pct >= 80) status = 'RIGHT BEHIND YOU!';
      else if (pct >= 55) status = 'CLOSING IN';
      else if (pct >= 28) status = 'STALKING';

      this.threatLabel.textContent = `${this.activeLevel.threatName.toUpperCase()}: ${status}`;
      this.threatBox.classList.toggle('critical', pct >= 70);

      // Red edge danger vignette above 50%
      if (pct > 50) {
        this.dangerVignette.style.opacity = String(((pct - 50) / 50) * 0.78);
      } else {
        this.dangerVignette.style.opacity = '0';
      }
    }

    onHotspotInspected(hotspot) {
      if (this.paused) return;
      this.audio.playClueFound();

      this.inspectTitle.textContent = hotspot.clueTitle;
      this.inspectBody.textContent = hotspot.detail;
      this.inspectCard.classList.remove('hidden');

      if (!this.discoveredHotspots.has(hotspot.id)) {
        this.discoveredHotspots.add(hotspot.id);
        this.roomRenderer.markDiscovered(hotspot.id);
        this.cluesCounter.textContent = `Clues: ${this.discoveredHotspots.size} / ${this.activeLevel.hotspots.length}`;

        // Update Clue Journal
        const emptyPlaceholder = this.clueJournalList.querySelector('.clue-empty');
        if (emptyPlaceholder) emptyPlaceholder.remove();

        const li = document.createElement('li');
        li.innerHTML = `<strong>${hotspot.clueTitle}</strong>${hotspot.clueSummary}`;
        this.clueJournalList.appendChild(li);
      }
    }

    showCurrentHint() {
      if (!this.activeLevel) return;
      const stage = this.activeLevel.stages[this.stageIndex];
      if (!stage) return;
      this.hintDisplay.textContent = `Whispered Hint: ${stage.hint}`;
      this.hintDisplay.classList.remove('hidden');
    }

    submitClockTime() {
      if (this.paused || !this.activeLevel) return;

      const { hour, minute } = this.clockWidget.getTime();
      const stage = this.activeLevel.stages[this.stageIndex];
      this.clockWidget.triggerFlash();

      if (hour === stage.targetHour && minute === stage.targetMinute) {
        // Correct alignment!
        this.audio.playSealUnlock();
        this.stageIndex++;
        this.renderSealDots();
        this.roomRenderer.setState({ unlockedSeals: this.stageIndex });
        this.hintDisplay.classList.add('hidden');

        if (this.stageIndex < this.activeLevel.stages.length) {
          // Multi-stage progression (Level 3 & Level 4)
          this.threat = Math.max(0, this.threat - this.activeLevel.solveRelief);
          this.updateThreatUI();
          this.updateStageObjective();
          this.clockFeedback.className = 'clock-feedback success';
          this.clockFeedback.textContent = `Seal unlocked! (${this.stageIndex}/${this.activeLevel.stages.length})`;
          this.showWhisperBanner('A brass bolt retracts! Something hisses angrily in the dark...');
          this.triggerShake('light');
        } else {
          // Level Cleared!
          this.completeCurrentLevel();
        }
      } else {
        // Wrong time! Discordant chime attracts threat
        this.mistakes++;
        this.audio.playWrongToll();
        this.threat = Math.min(100, this.threat + this.activeLevel.wrongPenalty);
        this.updateThreatUI();
        this.triggerShake('heavy');

        this.clockFeedback.className = 'clock-feedback error';
        this.clockFeedback.textContent = `Wrong chime! The noise drew it closer (+${this.activeLevel.wrongPenalty}% Threat).`;

        if (this.threat >= 100) {
          this.triggerGameOver(
            `The wrong bell echoed through ${this.activeLevel.roomName}, drawing ${this.activeLevel.threatName} straight to you.`
          );
        }
      }
    }

    completeCurrentLevel() {
      this.stopGameLoop();
      this.roomRenderer.stop();
      this.clockWidget.stop();
      this.audio.setGameplayState(false, false);
      this.dangerVignette.style.opacity = '0';

      const lvlId = this.activeLevel.id;
      const elapsed = Math.round(this.elapsedSeconds);
      this.saveData.totalTimeRun = (this.saveData.totalTimeRun || 0) + elapsed;
      this.saveData.totalMistakesRun = (this.saveData.totalMistakesRun || 0) + this.mistakes;

      const prevBest = this.saveData.completedLevels[lvlId]?.bestTime;
      this.saveData.completedLevels[lvlId] = {
        bestTime: prevBest ? Math.min(prevBest, elapsed) : elapsed
      };

      if (lvlId >= this.saveData.unlockedLevel && lvlId < 4) {
        this.saveData.unlockedLevel = lvlId + 1;
      }
      this.saveData.currentLevel = Math.min(4, lvlId + 1);
      this.persistSave();

      if (lvlId === 4) {
        // Final Escape & Victory!
        this.audio.playVictorySwell();
        this.victoryTotalTime.textContent = this.formatDuration(this.saveData.totalTimeRun);
        this.victoryTotalMistakes.textContent = String(this.saveData.totalMistakesRun);
        this.showScreen('screen-victory');
      } else {
        this.clearEyebrow.textContent = `${this.activeLevel.code} CLEARED`;
        this.clearTitle.textContent = `${this.activeLevel.title} — Escaped`;
        this.clearMessage.textContent = this.activeLevel.escapeMessage;
        this.clearTime.textContent = this.formatDuration(elapsed);
        this.clearThreat.textContent = `${Math.round(this.threat)}%`;
        this.clearMistakes.textContent = String(this.mistakes);
        this.showScreen('screen-level-clear');
      }
    }

    triggerGameOver(reason) {
      this.stopGameLoop();
      this.roomRenderer.stop();
      this.clockWidget.stop();
      this.audio.setGameplayState(false, false);
      this.audio.playGameOverSting();
      this.dangerVignette.style.opacity = '0.65';
      this.triggerShake('heavy');

      this.gameoverReason.textContent = reason;
      this.showScreen('screen-gameover');
    }

    pauseGame() {
      if (this.paused || this.currentScreenId !== 'screen-game') return;
      this.paused = true;
      this.audio.setGameplayState(true, true);
      this.overlayPause.classList.remove('hidden');
    }

    resumeGame() {
      if (!this.paused) return;
      this.paused = false;
      this.lastFrameTime = performance.now();
      this.audio.setGameplayState(true, false);
      this.overlayPause.classList.add('hidden');
    }

    exitGameplayToScreen(screenId) {
      this.paused = false;
      this.stopGameLoop();
      this.roomRenderer.stop();
      this.clockWidget.stop();
      this.audio.setGameplayState(false, false);
      this.dangerVignette.style.opacity = '0';
      this.overlayPause.classList.add('hidden');
      this.showScreen(screenId);
    }

    triggerShake(strength) {
      if (!this.saveData.settings.cameraShake) return;
      const cls = strength === 'heavy' ? 'shake-heavy' : 'shake-light';
      this.shell.classList.remove('shake-light', 'shake-heavy');
      void this.shell.offsetWidth; // trigger reflow
      this.shell.classList.add(cls);
      setTimeout(() => {
        this.shell.classList.remove(cls);
      }, 600);
    }

    formatDuration(sec) {
      const total = Math.max(0, Math.floor(sec));
      const m = String(Math.floor(total / 60)).padStart(2, '0');
      const s = String(total % 60).padStart(2, '0');
      return `${m}:${s}`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    global.clockRoomGame = new ClockRoomGame();
  });
})(window);
