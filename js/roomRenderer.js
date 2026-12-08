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

      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const r = i % 2 === 0 ? radius : radius - 14;
        const a = (i * Math.PI) / teeth;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawGrandfatherClockProp(ctx, cx, cy) {
      ctx.save();
      // Tall wooden cabinet
      ctx.fillStyle = '#251710';
      ctx.strokeStyle = '#4f3524';
      ctx.lineWidth = 2;
      ctx.fillRect(cx - 48, cy - 110, 96, 250);
      ctx.strokeRect(cx - 48, cy - 110, 96, 250);

      // Arched crown
      ctx.beginPath();
      ctx.arc(cx, cy - 110, 48, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      // Glowing antique face
      ctx.fillStyle = '#181410';
      ctx.beginPath();
      ctx.arc(cx, cy - 75, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Pendulum glass window
      ctx.fillStyle = '#0d0907';
      ctx.fillRect(cx - 24, cy - 20, 48, 130);
      ctx.strokeStyle = '#6e4e2a';
      ctx.strokeRect(cx - 24, cy - 20, 48, 130);

      // Gently swinging brass pendulum
      const swing = Math.sin(this.time * 2.2) * 0.22;
      ctx.save();
      ctx.translate(cx, cy - 15);
      ctx.rotate(swing);
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 95);
      ctx.stroke();
      ctx.fillStyle = '#e7c675';
      ctx.beginPath();
      ctx.arc(0, 98, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    drawEscapeDoor(ctx, W, H) {
      const dx = W * 0.78;
      const dy = H * 0.22;
      const dw = 128;
      const dh = H * 0.5;

      ctx.save();
      // Frame
      ctx.fillStyle = '#140e0b';
      ctx.fillRect(dx - 8, dy - 8, dw + 16, dh + 8);

      if (this.level.id === 4) {
        // Moonlight behind barred iron gate
        ctx.fillStyle = '#1b1016';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.strokeStyle = '#4e525a';
        ctx.lineWidth = 5;
        for (let bx = dx + 18; bx < dx + dw; bx += 22) {
          ctx.beginPath();
          ctx.moveTo(bx, dy);
          ctx.lineTo(bx, dy + dh);
          ctx.stroke();
        }
      } else {
        // Heavy oak door
        ctx.fillStyle = '#291a12';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.strokeStyle = '#4a3121';
        ctx.lineWidth = 3;
        ctx.strokeRect(dx, dy, dw, dh);
        ctx.strokeRect(dx + 14, dy + 18, dw - 28, dh * 0.36);
        ctx.strokeRect(dx + 14, dy + dh * 0.48, dw - 28, dh * 0.38);
      }

      // Brass Seal Indicators on the Door
      for (let i = 0; i < this.totalSeals; i++) {
        const unlocked = i < this.unlockedSeals;
        const sx = dx + dw * 0.5 + (i - (this.totalSeals - 1) / 2) * 26;
        const sy = dy + dh * 0.46;
        ctx.fillStyle = unlocked ? '#e7c675' : '#3a1a1c';
        ctx.strokeStyle = unlocked ? '#fff0c2' : '#8f161b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawHotspotObjects(ctx, W, H) {
      for (const hs of this.level.hotspots) {
        const cx = hs.x * W;
        const cy = hs.y * H;
        const rw = hs.w * W;
        const rh = hs.h * H;
        const x0 = cx - rw / 2;
        const y0 = cy - rh / 2;

        ctx.save();
        if (hs.id.includes('portrait') || hs.id.includes('calendar')) {
          // Wall frame (tilted if portrait)
          ctx.translate(cx, cy);
          ctx.rotate(hs.id.includes('portrait') ? -0.11 : 0.02);
          ctx.fillStyle = hs.id.includes('calendar') ? '#d7ccb8' : '#211917';
          ctx.strokeStyle = '#7c5d2c';
          ctx.lineWidth = 4;
          ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
          ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);

          if (hs.id.includes('portrait')) {
            // Silhouette + eerie eyes
            ctx.fillStyle = '#0e0b0b';
            ctx.beginPath();
            ctx.arc(0, -12, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#c89b3c';
            ctx.fillRect(-30, rh / 2 - 22, 60, 14);
          } else {
            // Red ink circles on calendar
            ctx.strokeStyle = '#a31b21';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(-16, -8, 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(16, 16, 12, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (hs.id.includes('mirror')) {
          ctx.fillStyle = '#1b232a';
          ctx.strokeStyle = '#8b6a34';
          ctx.lineWidth = 5;
          ctx.fillRect(x0, y0, rw, rh);
          ctx.strokeRect(x0, y0, rw, rh);
          // Crack & ghost clock inside glass
          ctx.strokeStyle = 'rgba(205, 224, 240, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 28, 0, Math.PI * 2);
          ctx.moveTo(x0 + 12, y0 + 14);
          ctx.lineTo(cx + 8, cy + 12);
          ctx.lineTo(x0 + rw - 10, y0 + rh - 18);
          ctx.stroke();
        } else if (hs.id.includes('bookshelf') || hs.id.includes('musicbox')) {
          ctx.fillStyle = '#261811';
          ctx.strokeStyle = '#4e3322';
          ctx.lineWidth = 3;
          ctx.fillRect(x0, y0, rw, rh);
          ctx.strokeRect(x0, y0, rw, rh);
          for (let row = 1; row <= 3; row++) {
            const sy = y0 + (rh / 4) * row;
            ctx.beginPath();
            ctx.moveTo(x0, sy);
            ctx.lineTo(x0 + rw, sy);
            ctx.stroke();
          }
          // Books / Music box glint
          ctx.fillStyle = '#8b2929';
          ctx.fillRect(x0 + 14, y0 + 14, 14, 26);
          ctx.fillStyle = '#c89b3c';
          ctx.fillRect(x0 + 32, y0 + 18, 12, 22);
        } else if (hs.id.includes('table') || hs.id.includes('desk') || hs.id.includes('ledger') || hs.id.includes('blueprint')) {
          ctx.fillStyle = '#2d1c12';
          ctx.strokeStyle = '#5a3a25';
          ctx.lineWidth = 2.5;
          ctx.fillRect(x0, y0 + 10, rw, 14);
          ctx.strokeRect(x0, y0 + 10, rw, 14);
          ctx.fillRect(x0 + 12, y0 + 24, 10, rh - 24);
          ctx.fillRect(x0 + rw - 22, y0 + 24, 10, rh - 24);
          // Open paper / journal on top
          ctx.fillStyle = '#dfd3bd';
          ctx.fillRect(cx - 26, y0 - 2, 52, 14);
        } else if (hs.id.includes('watch')) {
          ctx.fillStyle = '#c89b3c';
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#181410';
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();
        } else if (hs.id.includes('rune')) {
          ctx.fillStyle = '#27262a';
          ctx.strokeStyle = '#534f57';
          ctx.lineWidth = 3;
          ctx.fillRect(x0, y0, rw, rh);
          ctx.strokeRect(x0, y0, rw, rh);
          ctx.fillStyle = 'rgba(200, 155, 60, 0.7)';
          ctx.font = 'bold 18px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('XII', cx, cy + 6);
        }
        ctx.restore();
      }
    }

    drawThreatPresence(ctx, W, H) {
      if (this.threat < 20) return;
      const intensity = (this.threat - 20) / 80;

      // Dark encroaching border shadows
      const edgeGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * (0.45 - intensity * 0.16), W * 0.5, H * 0.5, W * 0.65);
      edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
      edgeGrad.addColorStop(1, `rgba(18, 3, 5, ${0.25 + intensity * 0.62})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, W, H);

      // Faint crimson eyes peering from the dark left corner when threat >= 58%
      if (this.threat >= 58) {
        const eyeAlpha = Math.min(0.95, (this.threat - 58) / 38);
        const bob = Math.sin(this.time * 2.5) * 3;
        ctx.save();
        ctx.fillStyle = `rgba(220, 38, 46, ${eyeAlpha})`;
        ctx.shadowColor = '#cf2a31';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(68, 250 + bob, 6, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(90, 250 + bob, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawHotspotOverlays(ctx, W, H) {
      const pulse = 0.55 + Math.sin(this.time * 3.4) * 0.3;
      for (const hs of this.level.hotspots) {
        const cx = hs.x * W;
        const cy = hs.y * H;
        const rw = hs.w * W;
        const rh = hs.h * H;
        const x0 = cx - rw / 2;
        const y0 = cy - rh / 2;

        const isHovered = this.hoveredHotspotId === hs.id;
        const isFound = this.discoveredIds.has(hs.id);

        ctx.save();
        ctx.strokeStyle = isHovered
          ? 'rgba(231, 198, 117, 0.95)'
          : isFound
          ? 'rgba(130, 212, 155, 0.45)'
          : `rgba(200, 155, 60, ${0.42 * pulse + 0.2})`;
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.setLineDash(isHovered ? [] : [5, 5]);
        ctx.strokeRect(x0, y0, rw, rh);
        ctx.restore();

        // Compact readable pill badge
        const badgeText = isFound ? `✓ ${hs.label}` : `? ${hs.label}`;
        ctx.save();
        ctx.font = '600 12px "Segoe UI", sans-serif';
        const textWidth = ctx.measureText(badgeText).width;
        const bw = textWidth + 16;
        const bh = 22;
        const bx = Math.max(8, Math.min(W - bw - 8, cx - bw / 2));
        const by = Math.max(8, y0 - 28);

        ctx.fillStyle = isHovered ? 'rgba(40, 28, 18, 0.96)' : 'rgba(12, 10, 11, 0.84)';
        ctx.strokeStyle = isFound ? '#6ec289' : isHovered ? '#e7c675' : 'rgba(200, 155, 60, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(bx, by, bw, bh, 6);
        } else {
          ctx.rect(bx, by, bw, bh);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isFound ? '#a6ebc0' : '#f3e7ce';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, bx + bw / 2, by + bh / 2);
        ctx.restore();
      }
    }
  }

  global.RoomRenderer = RoomRenderer;
})(window);
