// Cartoon 2D Stickman Action Renderer — inspired by classic vibrant stickman fighters.
// Features:
// - Solid black player stickman & vibrant colored enemies with bold WHITE comic outlines
// - Huge sweeping jagged white crescent slash arcs with soft glow on impact
// - Lush layered cartoon environments: Forest, Sunset Ridge, Moss Ruins, Twilight Castle, Volcano
// - Dynamic camera tracking & zoom, squash & stretch, body rotation, shadows, and impact sparks

import { ARENA_THEMES } from '../data/levels';

const POSES = {
  idle: {
    lean: 0.1, hipY: 0,
    lUpperArm: 0.52, lForeArm: -0.92, rUpperArm: 0.85, rForeArm: -1.12,
    lThigh: -0.26, lCalf: 0.16, rThigh: 0.36, rCalf: 0.1,
    headTilt: 0,
  },
  run: {
    lean: 0.45, hipY: 6,
    lUpperArm: -0.9, lForeArm: -0.8, rUpperArm: 1.0, rForeArm: -0.9,
    lThigh: -0.85, lCalf: 0.55, rThigh: 0.78, rCalf: 0.45,
    headTilt: 0.1,
  },
  punch: {
    lean: 0.36, hipY: 2,
    lUpperArm: -0.5, lForeArm: -1.05, rUpperArm: 1.58, rForeArm: 0.04,
    lThigh: -0.45, lCalf: 0.25, rThigh: 0.58, rCalf: 0.06,
    headTilt: 0.06,
  },
  jab: {
    lean: 0.3, hipY: 1,
    lUpperArm: 1.54, lForeArm: 0.04, rUpperArm: 0.42, rForeArm: -1.25,
    lThigh: -0.38, lCalf: 0.18, rThigh: 0.48, rCalf: 0.1,
    headTilt: 0.08,
  },
  hook: {
    lean: 0.44, hipY: 4,
    lUpperArm: -0.65, lForeArm: -1.0, rUpperArm: 1.3, rForeArm: 0.62,
    lThigh: -0.5, lCalf: 0.22, rThigh: 0.54, rCalf: 0.14,
    headTilt: 0.12,
  },
  kick: {
    lean: -0.58, hipY: 4,
    lUpperArm: -0.65, lForeArm: -0.6, rUpperArm: -0.25, rForeArm: -0.85,
    lThigh: -0.18, lCalf: 0.12, rThigh: 1.66, rCalf: -0.06,
    headTilt: 0.16,
  },
  lowkick: {
    lean: -0.28, hipY: 6,
    lUpperArm: -0.45, lForeArm: -0.85, rUpperArm: 0.58, rForeArm: -0.95,
    lThigh: -0.24, lCalf: 0.24, rThigh: 1.24, rCalf: 0.02,
    headTilt: -0.05,
  },
  knee: {
    lean: 0.26, hipY: -12,
    lUpperArm: -0.35, lForeArm: -0.9, rUpperArm: 0.9, rForeArm: -0.8,
    lThigh: -0.32, lCalf: 0.35, rThigh: 1.4, rCalf: 1.45,
    headTilt: 0.06,
  },
  uppercut: {
    lean: 0.16, hipY: -14,
    lUpperArm: -0.45, lForeArm: -0.95, rUpperArm: 2.38, rForeArm: -0.22,
    lThigh: -0.36, lCalf: 0.34, rThigh: 0.56, rCalf: 0.18,
    headTilt: -0.18,
  },
  flying_kick: {
    lean: -0.78, hipY: -14,
    lUpperArm: -1.1, lForeArm: -0.25, rUpperArm: 0.55, rForeArm: -0.35,
    lThigh: 0.52, lCalf: 1.45, rThigh: 1.72, rCalf: 0.0,
    headTilt: 0.3,
  },
  spin_kick: {
    lean: -0.5, hipY: -16,
    lUpperArm: -1.15, lForeArm: -0.1, rUpperArm: 1.15, rForeArm: -0.22,
    lThigh: -0.72, lCalf: 0.45, rThigh: 1.8, rCalf: -0.04,
    headTilt: -0.1,
  },
  ground_slam: {
    lean: 0.85, hipY: 14,
    lUpperArm: 1.9, lForeArm: -0.38, rUpperArm: 1.75, rForeArm: -0.18,
    lThigh: -0.48, lCalf: 0.65, rThigh: 0.58, rCalf: 0.52,
    headTilt: 0.3,
  },
  crouch: {
    lean: 0.52, hipY: 22,
    lUpperArm: -0.55, lForeArm: -1.15, rUpperArm: 0.4, rForeArm: -1.25,
    lThigh: -0.78, lCalf: 1.38, rThigh: 0.68, rCalf: 1.28,
    headTilt: -0.15,
  },
  air_combo: {
    lean: 0.2, hipY: -18,
    lUpperArm: -0.95, lForeArm: -0.3, rUpperArm: 1.85, rForeArm: -0.25,
    lThigh: 0.72, lCalf: 1.3, rThigh: 1.55, rCalf: 0.12,
    headTilt: 0.12,
  },
  backflip: {
    lean: -1.05, hipY: -16,
    lUpperArm: -1.2, lForeArm: -0.4, rUpperArm: 0.9, rForeArm: -0.5,
    lThigh: -0.6, lCalf: 1.2, rThigh: 0.45, rCalf: 1.1,
    headTilt: -0.45,
  },
  special: {
    lean: 0.54, hipY: -4,
    lUpperArm: -1.1, lForeArm: -0.2, rUpperArm: 1.62, rForeArm: 0.0,
    lThigh: -0.78, lCalf: 0.42, rThigh: 0.85, rCalf: 0.08,
    headTilt: 0.15,
  },
  block: {
    lean: -0.06, hipY: 4,
    lUpperArm: 1.25, lForeArm: -1.35, rUpperArm: 1.1, rForeArm: -1.45,
    lThigh: -0.35, lCalf: 0.28, rThigh: 0.38, rCalf: 0.22,
    headTilt: 0.1,
  },
  windup: {
    lean: -0.24, hipY: 6,
    lUpperArm: -0.88, lForeArm: -0.45, rUpperArm: -1.18, rForeArm: -0.58,
    lThigh: -0.45, lCalf: 0.3, rThigh: 0.5, rCalf: 0.15,
    headTilt: -0.1,
  },
  hit: {
    lean: -0.34, hipY: 3,
    lUpperArm: -0.75, lForeArm: -0.32, rUpperArm: 0.4, rForeArm: -0.28,
    lThigh: -0.25, lCalf: 0.35, rThigh: 0.45, rCalf: 0.1,
    headTilt: -0.34,
  },
  stumble: {
    lean: -0.46, hipY: 8,
    lUpperArm: -0.5, lForeArm: -0.6, rUpperArm: 0.2, rForeArm: -0.4,
    lThigh: -0.45, lCalf: 0.65, rThigh: 0.2, rCalf: 0.4,
    headTilt: -0.38,
  },
  knockback: {
    lean: -0.74, hipY: -12,
    lUpperArm: -1.3, lForeArm: -0.2, rUpperArm: -0.9, rForeArm: -0.1,
    lThigh: 0.2, lCalf: 0.8, rThigh: 0.6, rCalf: 0.5,
    headTilt: -0.48,
  },
  knockdown: {
    lean: -1.48, hipY: 42,
    lUpperArm: -0.6, lForeArm: 0.1, rUpperArm: 0.9, rForeArm: 0.15,
    lThigh: 1.15, lCalf: 0.25, rThigh: 1.38, rCalf: 0.12,
    headTilt: 0.3,
  },
  getup: {
    lean: 0.48, hipY: 22,
    lUpperArm: -0.2, lForeArm: -0.7, rUpperArm: 0.35, rForeArm: -0.9,
    lThigh: -0.4, lCalf: 1.15, rThigh: 0.65, rCalf: 0.95,
    headTilt: 0.15,
  },
  dodge: {
    lean: -0.58, hipY: 12,
    lUpperArm: 0.4, lForeArm: -1.1, rUpperArm: 0.8, rForeArm: -1.2,
    lThigh: -0.55, lCalf: 0.65, rThigh: 0.45, rCalf: 0.5,
    headTilt: -0.1,
  },
  stun: {
    lean: -0.12, hipY: 10,
    lUpperArm: -0.4, lForeArm: -0.4, rUpperArm: 0.45, rForeArm: -0.4,
    lThigh: -0.22, lCalf: 0.28, rThigh: 0.26, rCalf: 0.28,
    headTilt: 0.42,
  },
  victory: {
    lean: -0.04, hipY: -2,
    lUpperArm: -0.35, lForeArm: -0.4, rUpperArm: 2.55, rForeArm: -0.25,
    lThigh: -0.24, lCalf: 0.1, rThigh: 0.28, rCalf: 0.08,
    headTilt: -0.18,
  },
  defeat: {
    lean: -1.38, hipY: 38,
    lUpperArm: -0.4, lForeArm: 0.2, rUpperArm: 0.5, rForeArm: 0.2,
    lThigh: 0.4, lCalf: 1.2, rThigh: 0.9, rCalf: 0.6,
    headTilt: 0.45,
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createFighterPose() {
  return { ...POSES.idle };
}

export function lerpPose(current, targetState, speed, time, isIdleBob = true) {
  const target = POSES[targetState] || POSES.idle;
  const k = Math.min(1, speed);
  for (const key of Object.keys(POSES.idle)) {
    let val = target[key];
    if (isIdleBob && targetState === 'idle') {
      if (key === 'hipY') val += Math.sin(time * 4.2) * 3.0;
      if (key === 'rUpperArm') val += Math.sin(time * 4.2) * 0.08;
      if (key === 'lUpperArm') val -= Math.sin(time * 4.2) * 0.08;
    } else if (targetState === 'run') {
      const cyc = Math.sin(time * 16);
      if (key === 'lThigh') val = cyc * 0.85;
      if (key === 'rThigh') val = -cyc * 0.85;
      if (key === 'lUpperArm') val = -cyc * 0.9;
      if (key === 'rUpperArm') val = cyc * 0.9;
      if (key === 'hipY') val = Math.abs(cyc) * -6;
    } else if (targetState === 'windup') {
      if (key === 'hipY') val += Math.sin(time * 20) * 2.2;
    }
    current[key] = lerp(current[key], val, k);
  }
  return current;
}

export class GameCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1200;
    this.height = 480;
    this.time = 0;
    this.arenaKey = 'forest';
    this.ambient = this._generateAmbient(34);
    this.dirtSpecks = this._generateSpecks(68);
    this.resize();
  }

  _generateAmbient(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.015 + Math.random() * 0.04,
        size: 1.5 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.4,
      });
    }
    return arr;
  }

  _generateSpecks(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.5 + Math.random() * 4.2,
      });
    }
    return arr;
  }

  setArena(arenaKey) {
    if (ARENA_THEMES[arenaKey]) {
      this.arenaKey = arenaKey;
    }
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    this.width = w;
    this.height = h;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render({ dt, player, enemy, anim, quality = 'high', combo = 0, camera = null, transparentBg = false }) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const theme = ARENA_THEMES[this.arenaKey] || ARENA_THEMES.forest;
    const groundY = h * (transparentBg ? 0.84 : 0.8);

    const camZoom = camera?.zoom || 1;
    const camX = (camera?.xNorm ?? 0.5) * w;
    const camY = h * 0.58;

    if (transparentBg) {
      ctx.clearRect(0, 0, w, h);
    }

    ctx.save();
    ctx.translate(anim.shakeX, anim.shakeY);
    if (camZoom !== 1) {
      ctx.translate(w * 0.5, camY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-camX, -camY);
    }

    if (!transparentBg) {
      // 1. Rich sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, theme.skyTop);
      sky.addColorStop(0.55, theme.skyMid);
      sky.addColorStop(1, theme.skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(-100, -80, w + 200, h + 160);

      // 2. Soft diagonal atmospheric sunbeams for cinematic depth
      if (quality !== 'low') {
        ctx.save();
        ctx.fillStyle = theme.isDark ? 'rgba(255, 240, 180, 0.06)' : 'rgba(255, 255, 255, 0.14)';
        for (let i = 0; i < 3; i++) {
          const rx = w * (0.12 + i * 0.28) + Math.sin(this.time * 0.2 + i) * 18;
          ctx.beginPath();
          ctx.moveTo(rx, -40);
          ctx.lineTo(rx + 90, -40);
          ctx.lineTo(rx - 70, groundY + 10);
          ctx.lineTo(rx - 180, groundY + 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Drifting fluffy cartoon clouds with gentle parallax
      this._drawClouds(ctx, w, groundY, theme);

      // 4. Layered cartoon mountains & forest backdrop (subtle parallax shift!)
      const pShift = ((camera?.xNorm ?? 0.5) - 0.5) * -w * 0.14;
      ctx.save();
      ctx.translate(pShift * 0.35, 0);
      this._drawMountainsAndTrees(ctx, w, groundY, theme);
      ctx.restore();

      // 5. Mid-ground olive cliff / ruins / castle silhouettes
      ctx.save();
      ctx.translate(pShift * 0.7, 0);
      this._drawMidgroundCliff(ctx, w, groundY, theme);
      ctx.restore();

      // 6. Right wooden dojo post + swaying lantern
      this._drawArenaProps(ctx, w, groundY, theme);

      // 7. Lush cartoon grass turf + speckled brown earth cross-section + bushes/rocks
      this._drawCartoonGround(ctx, w, h, groundY, theme);

      // 8. Floating leaves / fireflies / volcanic embers
      if (quality !== 'low') {
        this._drawAmbient(ctx, dt, w, groundY, theme, quality);
      }
    }

    // 7. Motion trail afterimages
    for (const img of anim.afterimages) {
      const alpha = (img.life / img.maxLife) * 0.34;
      this._drawCartoonStickman(ctx, img.x, img.y, img.dir, img.pose, {
        body: '#ffffff',
        outline: img.color || '#ffffff',
        isPlayer: false,
      }, { alpha, scale: img.scale, weapon: 'none', headgear: 'none', shadow: false, outlineWidth: 0 });
    }

    const px = player.xNorm * w;
    const ex = enemy.xNorm * w;

    // 8. Enemy telegraph warning (clean bold cartoon exclamation!)
    if (enemy.warningActive) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 18);
      ctx.save();
      ctx.font = `900 ${enemy.isSpecialWarning ? 34 : 28}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#111827';
      const label = enemy.isSpecialWarning ? '!' : '!';
      const wy = groundY - 148 * (enemy.scale || 1) - pulse * 10;
      ctx.strokeText(label, ex, wy);
      ctx.fillStyle = enemy.isSpecialWarning ? '#ff1f4b' : '#facc15';
      ctx.fillText(label, ex, wy);
      ctx.restore();
    }

    // 9. Fighters (solid jet-black player with crisp WHITE comic outline, vibrant colored enemies!)
    const drawOrder =
      enemy.state === 'attack' || enemy.state === 'special_attack'
        ? ['player', 'enemy']
        : ['enemy', 'player'];

    const baseScale = Math.max(0.76, Math.min(1.26, h / 340));

    for (const who of drawOrder) {
      if (who === 'player') {
        this._drawCartoonStickman(
          ctx,
          px,
          groundY + (player.jumpOffset || 0),
          1,
          player.pose,
          {
            body: player.hitFlash > 0 ? '#ffffff' : '#0b0e14',
            outline: '#ffffff',
            accent: combo >= 15 ? '#00e5ff' : combo >= 5 ? '#facc15' : null,
            isPlayer: true,
          },
          {
            scale: baseScale * (player.scale || 1.08),
            scaleX: player.squashX || 1,
            scaleY: player.squashY || 1,
            rotation: player.rotation || 0,
            weapon: player.weaponStyle || 'fists',
            weaponColor: player.weaponColor || null,
            weaponGlow: player.weaponGlow || null,
            headgear: 'ninja_ref',
            isHero: true,
            vx: player.vx || 0,
            vy: player.vy || 0,
            blocking: player.state === 'block',
            shadow: true,
            groundY,
            capeFlow: Math.abs(player.vx || 0) > 0.3 ? 1.8 : 1,
          }
        );
      } else {
        this._drawCartoonStickman(
          ctx,
          ex,
          groundY + (enemy.jumpOffset || 0),
          -1,
          enemy.pose,
          {
            body: enemy.hitFlash > 0 ? '#ffffff' : enemy.colors.primary,
            outline: '#ffffff',
            accent: enemy.colors.glow,
            isPlayer: false,
          },
          {
            scale: baseScale * (enemy.scale || 1.04),
            scaleX: enemy.squashX || 1,
            scaleY: enemy.squashY || 1,
            rotation: enemy.rotation || 0,
            weapon: enemy.weapon || 'fists',
            headgear: enemy.headgear || 'none',
            blocking: enemy.state === 'block',
            shadow: true,
            groundY,
            isBoss: enemy.isBoss,
            capeFlow: Math.abs(enemy.vx || 0) > 0.3 ? 1.8 : 1,
          }
        );
      }
    }

    // 10. MASSIVE SWEEPING WHITE JAGGED CRESCENT SLASH ARCS (matching uploaded reference image!)
    for (const s of anim.slashes) {
      this._drawCrescentSlash(ctx, s, quality);
    }

    // 11. Cartoon shockwave rings
    for (const sw of anim.shockwaves) {
      const alpha = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (sw.lineWidth + 2) * alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Cartoon impact sparks & dust puffs
    for (const p of anim.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(17, 24, 39, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 13. Bold comic floating numbers (damage / CRIT / COUNTER)
    for (const ft of anim.texts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 14. Anime speed lines during high-speed dashes, flying kicks & overdrive WPM!
    if ((player.speedLineAlpha || 0) > 0.04 && quality !== 'low') {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, player.speedLineAlpha);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 10; i++) {
        const ly = groundY * (0.14 + ((i * 23) % 72) / 100);
        const offset = ((this.time * 1400 + i * 170) % (w + 260)) - 130;
        const len = 70 + ((i * 31) % 85);
        ctx.beginPath();
        ctx.moveTo(w - offset, ly);
        ctx.lineTo(w - offset - len, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 15. Brief crisp impact flash
    if (anim.flashAlpha > 0.01) {
      ctx.fillStyle = anim.flashColor;
      ctx.globalAlpha = anim.flashAlpha * 0.7;
      ctx.fillRect(-100, -80, w + 200, h + 160);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _drawClouds(ctx, w, groundY, theme) {
    ctx.save();
    ctx.fillStyle = theme.isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.56)';
    const clouds = [
      { base: 0.15, y: 0.18, s: 1.0, spd: 0.008 },
      { base: 0.48, y: 0.12, s: 1.25, spd: 0.006 },
      { base: 0.78, y: 0.22, s: 0.9, spd: 0.01 },
    ];
    for (const c of clouds) {
      const cx = (((c.base + this.time * c.spd) % 1.26) - 0.13) * w;
      const cy = groundY * c.y;
      const r = 24 * c.s;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.95, cy - r * 0.35, r * 1.15, 0, Math.PI * 2);
      ctx.arc(cx + r * 2.0, cy, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawMountainsAndTrees(ctx, w, groundY, theme) {
    // Distant cartoon peaks
    ctx.fillStyle = theme.mountainBack;
    ctx.beginPath();
    ctx.moveTo(-40, groundY);
    ctx.lineTo(w * 0.08, groundY * 0.32);
    ctx.lineTo(w * 0.2, groundY * 0.54);
    ctx.lineTo(w * 0.36, groundY * 0.26);
    ctx.lineTo(w * 0.54, groundY * 0.52);
    ctx.lineTo(w * 0.72, groundY * 0.22);
    ctx.lineTo(w * 0.88, groundY * 0.48);
    ctx.lineTo(w + 40, groundY * 0.3);
    ctx.lineTo(w + 40, groundY);
    ctx.closePath();
    ctx.fill();

    // Stylized pine trees / distant castle towers
    if (theme.id === 'castle') {
      ctx.fillStyle = theme.mountainMid;
      const towers = [0.16, 0.32, 0.5, 0.68, 0.82];
      for (const frac of towers) {
        const tx = frac * w;
        const tw = w * 0.07;
        const th = groundY * (frac === 0.5 ? 0.58 : 0.42);
        ctx.fillRect(tx - tw / 2, groundY - th, tw, th);
        // Battlements
        for (let b = 0; b < 3; b++) {
          ctx.fillRect(tx - tw / 2 + b * (tw * 0.38), groundY - th - 14, tw * 0.24, 14);
        }
        // Lit windows
        ctx.fillStyle = '#fde047';
        ctx.fillRect(tx - 5, groundY - th + 24, 10, 16);
        ctx.fillStyle = theme.mountainMid;
      }
      return;
    }

    ctx.fillStyle = theme.treeColor;
    const pineCount = 13;
    for (let i = 0; i < pineCount; i++) {
      const tx = (i / (pineCount - 1)) * w;
      const th = groundY * (0.28 + ((i * 37) % 10) * 0.025);
      const tw = 42 + ((i * 19) % 24);
      ctx.beginPath();
      ctx.moveTo(tx, groundY - th - 36);
      ctx.lineTo(tx - tw * 0.6, groundY - th * 0.35);
      ctx.lineTo(tx - tw * 0.25, groundY - th * 0.35);
      ctx.lineTo(tx - tw * 0.85, groundY);
      ctx.lineTo(tx + tw * 0.85, groundY);
      ctx.lineTo(tx + tw * 0.25, groundY - th * 0.35);
      ctx.lineTo(tx + tw * 0.6, groundY - th * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawMidgroundCliff(ctx, w, groundY, theme) {
    // Organic cartoon olive-green hill/cliff silhouette matching reference image!
    ctx.save();
    ctx.fillStyle = theme.cliffColor;
    ctx.strokeStyle = 'rgba(24, 34, 18, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, groundY);
    ctx.lineTo(-20, groundY * 0.56);
    ctx.quadraticCurveTo(w * 0.14, groundY * 0.46, w * 0.26, groundY * 0.52);
    ctx.quadraticCurveTo(w * 0.42, groundY * 0.42, w * 0.56, groundY * 0.54);
    ctx.quadraticCurveTo(w * 0.72, groundY * 0.48, w * 0.84, groundY * 0.56);
    ctx.lineTo(w + 20, groundY * 0.48);
    ctx.lineTo(w + 20, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle rock highlight ridge line
    ctx.strokeStyle = theme.cliffEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, groundY * 0.68);
    ctx.quadraticCurveTo(w * 0.26, groundY * 0.62, w * 0.48, groundY * 0.69);
    ctx.stroke();

    // Ruins stone archways in ruins theme
    if (theme.id === 'ruins') {
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      const rx = w * 0.22;
      ctx.fillRect(rx, groundY - 110, 26, 110);
      ctx.strokeRect(rx, groundY - 110, 26, 110);
      ctx.fillRect(rx + 96, groundY - 90, 26, 90);
      ctx.strokeRect(rx + 96, groundY - 90, 26, 90);
    }
    ctx.restore();
  }

  _drawArenaProps(ctx, w, groundY, theme) {
    // Iconic wooden lantern post on right edge & hanging lantern in top-center-left
    const sway = Math.sin(this.time * 2.1) * 4;
    ctx.save();
    ctx.strokeStyle = '#1b1008';
    ctx.lineWidth = 3.5;

    // Tall wooden beam post on right side
    const postX = w * 0.915;
    ctx.fillStyle = theme.postColor;
    ctx.beginPath();
    ctx.moveTo(postX - 18, groundY + 4);
    ctx.lineTo(postX - 12, -20);
    ctx.lineTo(postX + 24, -20);
    ctx.lineTo(postX + 20, groundY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Overhead beam arm extending slightly left
    ctx.fillRect(w * 0.36, -12, w * 0.56, 20);
    ctx.strokeRect(w * 0.36, -12, w * 0.56, 20);

    // Hanging lantern swaying gently
    const lx = w * 0.48 + sway;
    const ly = 56;
    ctx.strokeStyle = '#1b1008';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.48, 8);
    ctx.lineTo(lx, ly - 14);
    ctx.stroke();

    // Lantern glow
    const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 48);
    lg.addColorStop(0, theme.lanternGlow + '99');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 48, 0, Math.PI * 2);
    ctx.fill();

    // Lantern body
    ctx.fillStyle = theme.lanternGlow;
    ctx.fillRect(lx - 11, ly - 6, 22, 24);
    ctx.strokeRect(lx - 11, ly - 6, 22, 24);
    // Lantern roof cap
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(lx - 20, ly - 4);
    ctx.lineTo(lx, ly - 20);
    ctx.lineTo(lx + 20, ly - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawCartoonGround(ctx, w, h, groundY, theme) {
    // 1. Rich speckled brown soil earth cross-section
    const dirt = ctx.createLinearGradient(0, groundY + 14, 0, h);
    dirt.addColorStop(0, theme.dirtTop);
    dirt.addColorStop(1, theme.dirtBot);
    ctx.fillStyle = dirt;
    ctx.fillRect(-100, groundY + 10, w + 200, h - groundY + 120);

    // Cartoon earth pebbles/specks
    ctx.fillStyle = theme.dirtSpeck;
    for (const s of this.dirtSpecks) {
      const sx = s.x * w;
      const sy = groundY + 28 + s.y * Math.max(40, h - groundY - 24);
      ctx.beginPath();
      ctx.ellipse(sx, sy, s.r * 1.35, s.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Background grass bushes & round gray pebbles behind fighters
    const drawBush = (bx, scale) => {
      ctx.save();
      ctx.fillStyle = theme.grassMid;
      ctx.strokeStyle = theme.grassInk;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx - 36 * scale, groundY);
      ctx.lineTo(bx - 22 * scale, groundY - 26 * scale);
      ctx.lineTo(bx - 8 * scale, groundY - 12 * scale);
      ctx.lineTo(bx + 2 * scale, groundY - 34 * scale);
      ctx.lineTo(bx + 14 * scale, groundY - 14 * scale);
      ctx.lineTo(bx + 32 * scale, groundY - 24 * scale);
      ctx.lineTo(bx + 38 * scale, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawBush(w * 0.14, 1.05);
    drawBush(w * 0.82, 0.92);

    // Cartoon gray stones near right post
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.87, groundY - 5, 22, 11, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.905, groundY - 3, 14, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // 3. Vibrant green grass turf top strip with bold comic outline
    ctx.fillStyle = theme.grassTop;
    ctx.strokeStyle = theme.grassInk;
    ctx.lineWidth = 4;
    ctx.fillRect(-100, groundY - 4, w + 200, 18);

    // Wavy overhanging grass fringe
    ctx.fillStyle = theme.grassMid;
    ctx.beginPath();
    ctx.moveTo(-100, groundY + 12);
    const step = 32;
    for (let x = -100; x <= w + 140; x += step) {
      ctx.lineTo(x + step * 0.5, groundY + 26 + ((x * 13) % 10));
      ctx.lineTo(x + step, groundY + 12);
    }
    ctx.lineTo(w + 140, groundY + 6);
    ctx.lineTo(-100, groundY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top turf dark ink edge line
    ctx.strokeStyle = theme.grassInk;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-100, groundY - 3);
    ctx.lineTo(w + 140, groundY - 3);
    ctx.stroke();
  }

  _drawAmbient(ctx, dt, w, groundY, theme, quality) {
    const count = quality === 'medium' ? 16 : this.ambient.length;
    ctx.save();
    ctx.fillStyle = theme.particleColor;
    for (let i = 0; i < count; i++) {
      const p = this.ambient[i];
      p.y += (theme.id === 'volcano' ? -p.speed * 1.4 : p.speed) * dt;
      p.x += Math.sin(this.time * 1.2 + p.phase) * 0.012 * dt;
      if (p.y > 1) p.y = 0;
      if (p.y < 0) p.y = 1;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.ellipse(p.x * w, p.y * groundY, p.size * 1.4, p.size * 0.7, this.time + p.phase, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sweeping jagged white crescent slash arc matching the uploaded reference image!
  _drawCrescentSlash(ctx, s, quality) {
    const t = 1 - s.life / s.maxLife;
    const alpha = Math.pow(1 - t, 1.15);
    const rOuter = s.radius * 1.45 + t * 28;
    const rInner = rOuter * 0.62;

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.dir, 1);
    ctx.rotate(s.tilt + t * 0.25);
    ctx.globalAlpha = alpha;

    if (quality !== 'low') {
      ctx.shadowColor = '#fff7ed';
      ctx.shadowBlur = 22;
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    // Outer sweeping arc
    const startA = -1.72;
    const endA = 1.42;
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const ang = startA + (endA - startA) * u;
      // Add jagged anime speed spikes near top/bottom tips
      const spike = i === 3 || i === 15 ? 12 : 0;
      const x = Math.cos(ang) * (rOuter + spike);
      const y = Math.sin(ang) * (rOuter + spike);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    // Inner crescent return edge (thick middle, razor sharp tips!)
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const ang = startA + (endA - startA) * u;
      const thicknessFactor = Math.sin(u * Math.PI);
      const r = rOuter - (rOuter - rInner) * thicknessFactor;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawCartoonStickman(ctx, x, y, dir, pose, palette, opts = {}) {
    const scale = opts.scale || 1;
    const alpha = opts.alpha ?? 1;
    const outlineColor = palette.outline || '#ffffff';
    const bodyColor = palette.body || '#0b0e14';
    const outlinePad = opts.outlineWidth !== undefined ? opts.outlineWidth : 6.2;

    // Ground contact shadow
    if (opts.shadow) {
      const airHeight = Math.max(0, (opts.groundY || y) - y);
      const shadowScale = Math.max(0.45, 1 - airHeight / 280);
      ctx.save();
      ctx.fillStyle = `rgba(17, 24, 39, ${(0.34 * shadowScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(x, (opts.groundY || y) + 1, 34 * scale * shadowScale, 7.5 * scale * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(dir * scale * (opts.scaleX || 1), scale * (opts.scaleY || 1));
    if (opts.rotation) {
      ctx.translate(0, -54);
      ctx.rotate(opts.rotation);
      ctx.translate(0, 54);
    }

    const thighLen = 29;
    const calfLen = 27;
    const torsoLen = 40;
    const upperArmLen = 22;
    const foreArmLen = 21;
    const headR = 14.5;

    const hipX = 0;
    const hipY = -52 + pose.hipY;
    const shoulderX = hipX + Math.sin(pose.lean) * torsoLen;
    const shoulderY = hipY - Math.cos(pose.lean) * torsoLen;
    const neckX = shoulderX + Math.sin(pose.lean) * 6;
    const neckY = shoulderY - Math.cos(pose.lean) * 6;
    const headX = neckX + Math.sin(pose.lean + pose.headTilt) * (headR - 1);
    const headY = neckY - Math.cos(pose.lean + pose.headTilt) * (headR - 1);

    const legCalc = (a1, a2) => {
      const mx = hipX + Math.sin(a1) * thighLen;
      const my = hipY + Math.cos(a1) * thighLen;
      const ex = mx + Math.sin(a1 + a2) * calfLen;
      const ey = my + Math.cos(a1 + a2) * calfLen;
      return { mx, my, ex, ey };
    };
    const armCalc = (a1, a2) => {
      const ang1 = a1 - Math.PI * 0.5;
      const mx = shoulderX + Math.cos(ang1) * upperArmLen;
      const my = shoulderY - Math.sin(ang1) * upperArmLen;
      const ang2 = ang1 + a2;
      const ex = mx + Math.cos(ang2) * foreArmLen;
      const ey = my - Math.sin(ang2) * foreArmLen;
      return { mx, my, ex, ey, angle: ang2 };
    };

    const lLeg = legCalc(pose.lThigh, pose.lCalf);
    const rLeg = legCalc(pose.rThigh, pose.rCalf);
    const lArm = armCalc(pose.lUpperArm, pose.lForeArm);
    const rArm = armCalc(pose.rUpperArm, pose.rForeArm);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawPass = (lw, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      // Back leg
      ctx.moveTo(hipX, hipY); ctx.lineTo(lLeg.mx, lLeg.my); ctx.lineTo(lLeg.ex, lLeg.ey);
      // Front leg
      ctx.moveTo(hipX, hipY); ctx.lineTo(rLeg.mx, rLeg.my); ctx.lineTo(rLeg.ex, rLeg.ey);
      // Torso
      ctx.moveTo(hipX, hipY); ctx.lineTo(shoulderX, shoulderY);
      // Back arm
      ctx.moveTo(shoulderX, shoulderY); ctx.lineTo(lArm.mx, lArm.my); ctx.lineTo(lArm.ex, lArm.ey);
      // Front arm
      ctx.moveTo(shoulderX, shoulderY); ctx.lineTo(rArm.mx, rArm.my); ctx.lineTo(rArm.ex, rArm.ey);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(headX, headY, headR + (lw - 11) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    };

    // PASS 1: Bold crisp WHITE comic outer sticker border (exact reference image feel!)
    if (outlinePad > 0) {
      drawPass(11.5 + outlinePad, outlineColor);
    }

    // PASS 2: Solid crisp silhouette body fill
    drawPass(11.5, bodyColor);

    // EXACT REFERENCE PLAYER WARRIOR:
    // Jet-black body + white comic outline + crimson headband + dual pointed billowing tails + electric-cyan glowing eye visor!
    if (opts.headgear === 'ninja_ref' || opts.isHero) {
      const tilt = pose.lean + pose.headTilt;
      const flutter1 = Math.sin(this.time * 13 + (opts.vx || 0) * 2) * (opts.capeFlow || 1) * 4.5;
      const flutter2 = Math.cos(this.time * 11 + (opts.vy || 0) * 0.01) * (opts.capeFlow || 1) * 4.0;
      const speedLag = Math.min(18, Math.abs(opts.vx || 0) * 14);

      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(tilt * 0.72);

      // Two fierce pointed flowing crimson headband tails (drawn behind headband wrap)
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-headR + 3, -5);
      ctx.lineTo(-headR - 27 - speedLag, -15 + flutter1 * 0.75);
      ctx.lineTo(-headR - 17 - speedLag * 0.6, -4 + flutter1 * 0.35);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(-headR + 3, -1);
      ctx.lineTo(-headR - 25 - speedLag * 0.9, 5 + flutter2 * 0.85);
      ctx.lineTo(-headR - 12 - speedLag * 0.45, 0 + flutter2 * 0.35);
      ctx.closePath();
      ctx.fill();

      // Bright crimson forehead headband wrapping cleanly across the head
      ctx.fillStyle = '#ff204e';
      ctx.beginPath();
      ctx.moveTo(-headR + 0.5, -7.2);
      ctx.lineTo(headR - 0.5, -8.5);
      ctx.lineTo(headR - 0.5, -3.2);
      ctx.lineTo(-headR + 0.5, -1.8);
      ctx.closePath();
      ctx.fill();

      // Sharp angular electric-cyan glowing eye visor matching reference image!
      ctx.save();
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(1.5, -1.2);
      ctx.lineTo(headR - 2.2, -3.8);
      ctx.lineTo(headR - 4.0, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();
    } else if (opts.headgear === 'bandana') {
      const col = palette.accent || '#ef4444';
      const flutter = Math.sin(this.time * 11) * 6;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(headX - headR, headY - 4);
      ctx.lineTo(headX + headR, headY - 5);
      ctx.moveTo(headX - headR, headY - 4);
      ctx.quadraticCurveTo(headX - headR - 14, headY - 10 + flutter, headX - headR - 26, headY + 3 + flutter);
      ctx.stroke();
    } else if (opts.headgear === 'horns') {
      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(headX - 6, headY - headR + 2);
      ctx.lineTo(headX - 16, headY - headR - 18);
      ctx.lineTo(headX + 2, headY - headR - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (opts.headgear === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headX - 12, headY - headR - 2);
      ctx.lineTo(headX - 12, headY - headR - 16);
      ctx.lineTo(headX - 5, headY - headR - 9);
      ctx.lineTo(headX, headY - headR - 19);
      ctx.lineTo(headX + 5, headY - headR - 9);
      ctx.lineTo(headX + 12, headY - headR - 16);
      ctx.lineTo(headX + 12, headY - headR - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (opts.headgear === 'ronin') {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(headX - 24, headY - 6);
      ctx.lineTo(headX, headY - headR - 15);
      ctx.lineTo(headX + 24, headY - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Optional bold cartoon weapon (renders player's equipped Katana/Sword/Dual Blades/Hammer/Scythe!)
    if (opts.weapon && opts.weapon !== 'fists' && opts.weapon !== 'none') {
      const bladeCol = opts.weaponColor || bodyColor;
      const edgeCol = opts.weaponGlow || '#ffffff';
      const drawBlade = (hx, hy, ang) => {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(-ang);
        if (opts.weapon === 'hammer') {
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(36, 0); ctx.stroke();
          ctx.fillStyle = edgeCol;
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 2.6;
          ctx.fillRect(30, -13, 15, 26);
          ctx.strokeRect(30, -13, 15, 26);
        } else if (opts.weapon === 'scythe') {
          ctx.strokeStyle = bladeCol;
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(50, 0); ctx.stroke();
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(44, 14, 21, -Math.PI * 0.55, Math.PI * 0.14); ctx.stroke();
        } else if (opts.weapon === 'greatsword') {
          ctx.fillStyle = edgeCol;
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(48, -3); ctx.lineTo(58, 0); ctx.lineTo(48, 3); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          // Katana / dual blade with bold comic ink border, gold tsuba guard & bright glowing edge!
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 7.5;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(48, -4); ctx.stroke();
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = 3.6;
          ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(48, -4); ctx.stroke();
          // Gold tsuba guard matching reference emblem
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3.8;
          ctx.beginPath(); ctx.moveTo(3, -8); ctx.lineTo(5, 7); ctx.stroke();
        }
        ctx.restore();
      };
      drawBlade(rArm.ex, rArm.ey, rArm.angle);
      if (opts.weapon === 'dual') {
        drawBlade(lArm.ex, lArm.ey, lArm.angle);
      }
    }

    // Comic block shield arc
    if (opts.blocking) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(shoulderX + 20, shoulderY + 10, 38, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
