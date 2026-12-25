// Animation manager: manages particles, floating combat text, slash arcs, shockwaves,
// screen shake trauma, hitstop freeze frames, and afterimages efficiently with pooling/caps.

export class AnimationManager {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shockwaves = [];
    this.slashes = [];
    this.afterimages = [];
    this.shakeTrauma = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitstop = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.quality = 'high'; // high | medium | low
    this.reducedMotion = false;
  }

  setPreferences(quality = 'high', reducedMotion = false) {
    this.quality = quality;
    this.reducedMotion = reducedMotion;
  }

  clear() {
    this.particles = [];
    this.texts = [];
    this.shockwaves = [];
    this.slashes = [];
    this.afterimages = [];
    this.shakeTrauma = 0;
    this.hitstop = 0;
    this.flashAlpha = 0;
  }

  addShake(amount) {
    if (this.reducedMotion) return;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  addHitstop(durationSec) {
    if (this.reducedMotion) return;
    this.hitstop = Math.max(this.hitstop, Math.min(0.08, durationSec));
  }

  addFlash(color = '#ffffff', alpha = 0.25) {
    if (this.reducedMotion && alpha > 0.14) alpha = 0.12;
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnSparks(x, y, color = '#00e5ff', count = 16, speed = 260) {
    const mult = this.quality === 'low' ? 0.35 : this.quality === 'medium' ? 0.65 : 1;
    const n = Math.max(4, Math.round(count * mult));
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 180) this.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 1.8 + Math.random() * 3.2,
        color,
        life: 0.28 + Math.random() * 0.35,
        maxLife: 0.63,
        gravity: 520,
      });
    }
  }

  spawnDust(x, y, dir = 1, count = 7) {
    if (this.quality === 'low') return;
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 180) this.particles.shift();
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 6,
        vx: dir * (40 + Math.random() * 110),
        vy: -20 - Math.random() * 65,
        size: 3 + Math.random() * 5,
        color: 'rgba(148, 163, 184, 0.45)',
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: -40,
      });
    }
  }

  spawnShockwave(x, y, color = '#00e5ff', maxRadius = 110, lineWidth = 4) {
    this.shockwaves.push({
      x,
      y,
      radius: 12,
      maxRadius,
      color,
      lineWidth,
      life: 0.34,
      maxLife: 0.34,
    });
  }

  spawnSlash(x, y, dir = 1, color = '#00e5ff', radius = 64, thickness = 10) {
    this.slashes.push({
      x,
      y,
      dir,
      color,
      radius,
      thickness,
      life: 0.24,
      maxLife: 0.24,
      tilt: (Math.random() - 0.5) * 0.7,
    });
  }

  spawnText(x, y, text, color = '#ffffff', size = 24, isBig = false) {
    if (this.texts.length > 24) this.texts.shift();
    this.texts.push({
      x: x + (Math.random() - 0.5) * 24,
      y,
      text,
      color,
      size,
      vy: isBig ? -72 : -58,
      life: isBig ? 1.15 : 0.88,
      maxLife: isBig ? 1.15 : 0.88,
      isBig,
    });
  }

  spawnAfterimage(x, y, dir, color, pose, scale = 1) {
    if (this.quality === 'low' || this.reducedMotion) return;
    if (this.afterimages.length > 14) this.afterimages.shift();
    this.afterimages.push({
      x,
      y,
      dir,
      color,
      pose: { ...pose },
      scale,
      life: 0.22,
      maxLife: 0.22,
    });
  }

  update(dt) {
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
    }

    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
      const mag = this.shakeTrauma * this.shakeTrauma * 14;
      this.shakeX = (Math.random() * 2 - 1) * mag;
      this.shakeY = (Math.random() * 2 - 1) * mag;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - s.life / s.maxLife;
      s.radius = 12 + (s.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }
}

