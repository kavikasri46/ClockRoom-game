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

    start() {
      if (this.running) return;
      this.running = true;
      const tick = () => {
        if (!this.running) return;
        this.pendulumPhase += 0.045;
        if (this.glowBoost > 0) {
          this.glowBoost = Math.max(0, this.glowBoost - 0.04);
        }
        this.render();
        this.animFrame = requestAnimationFrame(tick);
      };
      this.animFrame = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      if (this.animFrame) {
        cancelAnimationFrame(this.animFrame);
        this.animFrame = null;
      }
    }

    render() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      const cx = this.cx;
      const cy = this.cy;
      const r = this.radius;

      ctx.clearRect(0, 0, W, H);

      // Swinging Pendulum underneath the clock face
      ctx.save();
      ctx.translate(cx, cy + r - 8);
      ctx.rotate(Math.sin(this.pendulumPhase) * 0.2);
      ctx.strokeStyle = '#9b742c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 56);
      ctx.stroke();

      const bobGrad = ctx.createRadialGradient(-3, 58, 2, 0, 60, 14);
      bobGrad.addColorStop(0, '#f4dc98');
      bobGrad.addColorStop(1, '#8c6421');
      ctx.fillStyle = bobGrad;
      ctx.beginPath();
      ctx.arc(0, 60, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Outer Antique Brass Frame
      ctx.save();
      const rimGrad = ctx.createRadialGradient(cx, cy, r - 12, cx, cy, r + 10);
      rimGrad.addColorStop(0, '#6a4b1d');
      rimGrad.addColorStop(0.5, '#d1a347');
      rimGrad.addColorStop(1, '#3b2810');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
      ctx.fill();

      // Dial Face
      const dialGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      dialGrad.addColorStop(0, '#1e1916');
      dialGrad.addColorStop(0.75, '#121010');
      dialGrad.addColorStop(1, '#090809');
      ctx.fillStyle = dialGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Optional submit glow ring
      if (this.glowBoost > 0) {
        ctx.strokeStyle = `rgba(231, 198, 117, ${this.glowBoost * 0.85})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Inner Ornamental Ring
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.64, 0, Math.PI * 2);
      ctx.stroke();

      // Minute Tick Marks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 5 === 0;
        const r1 = r - (isMajor ? 11 : 6);
        const r2 = r - 2;
        ctx.strokeStyle = isMajor ? '#e7c675' : 'rgba(200, 155, 60, 0.45)';
        ctx.lineWidth = isMajor ? 2.2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }

      // Roman Numerals (Crisp & Readable)
      ctx.fillStyle = '#ece2cc';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nr = r - 25;
        ctx.fillText(ROMAN_NUMERALS[i], cx + Math.cos(a) * nr, cy + Math.sin(a) * nr);
      }

      // Hour Hand (Glowing Antique Gold)
      const hrAngle = (((this.hour % 12) + this.minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      this.drawHand(ctx, cx, cy, hrAngle, r * 0.48, 6, '#e7c675', 'rgba(231, 198, 117, 0.55)');

      // Minute Hand (Glowing Crimson Gold)
      const minAngle = (this.minute / 60) * Math.PI * 2 - Math.PI / 2;
      this.drawHand(ctx, cx, cy, minAngle, r * 0.74, 3.6, '#d9484e', 'rgba(207, 42, 49, 0.65)');

      // Center Brass Cap
      ctx.fillStyle = '#e7c675';
      ctx.strokeStyle = '#1b140d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    drawHand(ctx, cx, cy, angle, length, width, color, shadowColor) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(length, 0);
      ctx.stroke();

      // Pointer tip diamond
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(length, 0, width * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  global.ClockWidget = ClockWidget;
})(window);
