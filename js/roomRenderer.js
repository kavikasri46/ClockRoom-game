/* ==========================================================================
   G0233 - CLOCK ROOM
   Atmospheric 2D Canvas Abandoned Room & Lantern Renderer
   ========================================================================== */

(function (global) {
  'use strict';

  class RoomRenderer {
    constructor(canvas, onHotspotClick) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onHotspotClick = onHotspotClick;

      this.level = null;
      this.discoveredIds = new Set();
      this.unlockedSeals = 0;
      this.totalSeals = 1;
      this.threat = 0; // 0..100
      this.reducedFlicker = false;

      this.pointer = { x: 450, y: 280, inside: false };
      this.hoveredHotspotId = null;
      this.animFrame = null;
      this.running = false;
      this.time = 0;

      // Floating dust particles
      this.dust = Array.from({ length: 42 }, () => ({
        x: Math.random() * 900,
        y: Math.random() * 580,
        r: 0.9 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.1 - Math.random() * 0.25,
        alpha: 0.15 + Math.random() * 0.4
      }));

      this.bindEvents();
    }

    bindEvents() {
      const toCanvasCoords = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
        };
      };

      this.canvas.addEventListener('pointermove', (e) => {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.inside = true;
        this.updateHover(pt.x, pt.y);
      });

      this.canvas.addEventListener('pointerleave', () => {
        this.pointer.inside = false;
        this.hoveredHotspotId = null;
        this.canvas.style.cursor = 'crosshair';
      });

      this.canvas.addEventListener('click', (e) => {
        if (!this.level) return;
        const pt = toCanvasCoords(e.clientX, e.clientY);
        const hit = this.hitTestHotspot(pt.x, pt.y);
        if (hit && typeof this.onHotspotClick === 'function') {
          this.onHotspotClick(hit);
        }
      });
    }

    hitTestHotspot(px, py) {
      if (!this.level) return null;
      const W = this.canvas.width;
      const H = this.canvas.height;
      for (const hs of this.level.hotspots) {
        const rx = (hs.x - hs.w / 2) * W;
        const ry = (hs.y - hs.h / 2) * H;
        const rw = hs.w * W;
        const rh = hs.h * H;
        if (px >= rx && px <= rx + rw && py >= ry && py <= ry + rh) {
          return hs;
        }
      }
      return null;
    }

    updateHover(px, py) {
      const hit = this.hitTestHotspot(px, py);
      this.hoveredHotspotId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    }

    setLevel(level) {
      this.level = level;
      this.discoveredIds.clear();
      this.unlockedSeals = 0;
      this.totalSeals = level.stages.length;
      this.threat = 0;
      this.hoveredHotspotId = null;
    }

    markDiscovered(id) {
      this.discoveredIds.add(id);
    }

    setState({ threat, unlockedSeals, reducedFlicker }) {
      if (typeof threat === 'number') this.threat = threat;
      if (typeof unlockedSeals === 'number') this.unlockedSeals = unlockedSeals;
      if (typeof reducedFlicker === 'boolean') this.reducedFlicker = reducedFlicker;
    }

    start() {
      if (this.running) return;
      this.running = true;
      const loop = () => {
        if (!this.running) return;
        this.time += 0.016;
        this.render();
        this.animFrame = requestAnimationFrame(loop);
      };
      this.animFrame = requestAnimationFrame(loop);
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
      if (!this.level) return;

      const theme = this.level.theme;
      ctx.clearRect(0, 0, W, H);

      // 1. Back Wall & Peeling Wallpaper
      const wallGrad = ctx.createLinearGradient(0, 0, 0, H * 0.72);
      wallGrad.addColorStop(0, theme.wallTop);
      wallGrad.addColorStop(1, theme.wallBottom);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, W, H * 0.72);

      // Vertical wallpaper strips & subtle stains
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 2;
      for (let x = 45; x < W; x += 75) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H * 0.72);
        ctx.stroke();
      }

      // Wainscoting wooden trim
      ctx.fillStyle = '#1b120d';
      ctx.fillRect(0, H * 0.57, W, H * 0.15);
      ctx.strokeStyle = '#3c281c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.57);
      ctx.lineTo(W, H * 0.57);
      ctx.stroke();

      // 2. Wooden Floorboards with Perspective
      const floorGrad = ctx.createLinearGradient(0, H * 0.72, 0, H);
      floorGrad.addColorStop(0, theme.floorColor);
      floorGrad.addColorStop(1, '#080606');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);

      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 2;
      for (let i = -4; i <= 10; i++) {
        const startX = W * 0.5 + i * 95;
        const endX = W * 0.5 + i * 165;
        ctx.beginPath();
        ctx.moveTo(startX, H * 0.72);
        ctx.lineTo(endX, H);
        ctx.stroke();
      }

      // 3. Level 4 Giant Rotating Background Gears
      if (theme.hasGears) {
        this.drawGear(ctx, 210, 180, 95, 12, this.time * 0.25, 'rgba(92, 42, 34, 0.35)');
        this.drawGear(ctx, 370, 145, 65, 10, -this.time * 0.38, 'rgba(130, 88, 36, 0.28)');
        this.drawGear(ctx, 640, 195, 110, 14, this.time * 0.2, 'rgba(92, 42, 34, 0.32)');
      }

      // 4. Overhead Hanging Lamp & Flickering Cone
      const flickerWave = this.reducedFlicker
        ? 1
        : 0.88 + Math.sin(this.time * 7.3) * 0.05 + (Math.sin(this.time * 29) > 0.94 ? -0.25 : 0);

      ctx.strokeStyle = '#2e2520';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, 0);
      ctx.lineTo(W * 0.5, 64);
      ctx.stroke();

      ctx.fillStyle = '#2d231b';
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 30, 78);
      ctx.lineTo(W * 0.5 + 30, 78);
      ctx.lineTo(W * 0.5 + 12, 58);
      ctx.lineTo(W * 0.5 - 12, 58);
      ctx.closePath();
      ctx.fill();

      const coneGrad = ctx.createRadialGradient(W * 0.5, 82, 10, W * 0.5, 290, 390);
      coneGrad.addColorStop(0, `rgba(235, 194, 105, ${0.26 * flickerWave})`);
      coneGrad.addColorStop(0.55, theme.accentGlow);
      coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coneGrad;
      ctx.fillRect(0, 0, W, H);

      // 5. Center Antique Grandfather Clock Prop (visual anchor of the room)
      this.drawGrandfatherClockProp(ctx, W * 0.5, H * 0.44);

      // 6. Escape Door (Right Side) with Glowing Seals
      this.drawEscapeDoor(ctx, W, H);

      // 7. Room Furniture & Interactive Hotspots
      this.drawHotspotObjects(ctx, W, H);

      // 8. Floating Dust Motes
      for (const p of this.dust) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < 0) p.y = H;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;

        ctx.fillStyle = `rgba(232, 210, 165, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 9. Low Drifting Fog Layer
      const fogGrad = ctx.createLinearGradient(0, H * 0.75, 0, H);
      fogGrad.addColorStop(0, 'rgba(20, 22, 26, 0)');
      fogGrad.addColorStop(1, `rgba(18, 20, 24, ${0.38 + (this.threat / 100) * 0.25})`);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, H * 0.74, W, H * 0.26);

      // 10. Interactive Cursor Lantern Glow
      const lx = this.pointer.inside ? this.pointer.x : W * 0.46;
      const ly = this.pointer.inside ? this.pointer.y : H * 0.48;
      const lantern = ctx.createRadialGradient(lx, ly, 16, lx, ly, 210);
      lantern.addColorStop(0, 'rgba(255, 222, 150, 0.22)');
      lantern.addColorStop(0.5, 'rgba(200, 155, 60, 0.08)');
      lantern.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lantern;
      ctx.fillRect(0, 0, W, H);

      // 11. Unseen Threat Creeping Shadows & Crimson Eyes at High Threat
      this.drawThreatPresence(ctx, W, H);

      // 12. Hotspot Labels & Inspection Indicators (always crisp and readable)
      this.drawHotspotOverlays(ctx, W, H);
    }

    drawGear(ctx, cx, cy, radius, teeth, angle, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.2)';
      ctx.lineWidth = 2;


  }
  global.RoomRenderer = RoomRenderer;
})(window);
