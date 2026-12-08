/* ==========================================================================
   G0233 - CLOCK ROOM
   Interactive Antique Clock Canvas Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const ROMAN_NUMERALS = [
    'XII', 'I', 'II', 'III', 'IV', 'V',
    'VI', 'VII', 'VIII', 'IX', 'X', 'XI'
  ];

  class ClockWidget {
    constructor(canvas, onChange) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onChange = onChange;

      this.hour = 12; // 1..12
      this.minute = 0; // 0..55 (steps of 5)
      this.dragging = null; // 'hour' | 'minute' | null
      this.glowBoost = 0; // feedback flash on chime
      this.pendulumPhase = 0;
      this.animFrame = null;
      this.running = false;

      this.cx = canvas.width / 2;
      this.cy = 140;
      this.radius = 114;

      this.bindPointerEvents();
    }

    bindPointerEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
          y: (e.clientY - rect.top) * (this.canvas.height / rect.height)
        };
      };

      const angleFromCenter = (pt) => {
        let ang = Math.atan2(pt.y - this.cy, pt.x - this.cx) + Math.PI / 2;
        if (ang < 0) ang += Math.PI * 2;
        return ang;
      };

      const updateFromPointer = (pt) => {
        const ang = angleFromCenter(pt);
        if (this.dragging === 'hour') {
          let h = Math.round((ang / (Math.PI * 2)) * 12) % 12;
          if (h === 0) h = 12;
          if (h !== this.hour) {
            this.hour = h;
            this.emitChange(true);
          }
        } else if (this.dragging === 'minute') {
          let m = (Math.round((ang / (Math.PI * 2)) * 12) * 5) % 60;
          if (m !== this.minute) {
            this.minute = m;
            this.emitChange(true);
          }
        }
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        const pt = getPos(e);
        const dx = pt.x - this.cx;
        const dy = pt.y - this.cy;
        const dist = Math.hypot(dx, dy);
        if (dist > this.radius + 14) return;

        // Compare angle distance to current hour & minute hands, plus inner vs outer ring
        const ptAng = angleFromCenter(pt);
        const minAng = (this.minute / 60) * Math.PI * 2;
        const hrAng = (((this.hour % 12) + this.minute / 60) / 12) * Math.PI * 2;

        const angDiff = (a, b) => {
          let d = Math.abs(a - b);
          return d > Math.PI ? Math.PI * 2 - d : d;
        };

        if (dist < this.radius * 0.52 || angDiff(ptAng, hrAng) < angDiff(ptAng, minAng) * 0.75) {
          this.dragging = 'hour';
        } else {
          this.dragging = 'minute';
        }

        this.canvas.setPointerCapture(e.pointerId);
        updateFromPointer(pt);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.dragging) return;
        updateFromPointer(getPos(e));
      });

      const stopDrag = () => {
        this.dragging = null;
      };
      this.canvas.addEventListener('pointerup', stopDrag);
      this.canvas.addEventListener('pointercancel', stopDrag);
    }

    setTime(hour, minute, silent = false) {
      let h = ((hour - 1) % 12 + 12) % 12 + 1;
      let m = ((minute % 60) + 60) % 60;
      this.hour = h;
      this.minute = m;
      this.emitChange(!silent);
    }

    adjustHour(delta) {
      this.setTime(this.hour + delta, this.minute, false);
    }

    adjustMinute(delta) {
      const next = this.minute + delta;
      this.setTime(this.hour, next, false);
    }

    getTime() {
      return { hour: this.hour, minute: this.minute };
    }

    getFormattedTime() {
      const hh = String(this.hour).padStart(2, '0');
      const mm = String(this.minute).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    triggerFlash() {
      this.glowBoost = 1;
    }

    emitChange(playSound) {
      if (playSound && global.ClockRoomAudio) {
        global.ClockRoomAudio.playGearStep();
      }
      if (typeof this.onChange === 'function') {
        this.onChange(this.hour, this.minute, this.getFormattedTime());
      }
    }

  }
  global.ClockWidget = ClockWidget;
})(window);
