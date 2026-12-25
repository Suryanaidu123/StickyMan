// Live animated cartoon stickman duel rendered behind the Home Screen.
// Features the iconic black warrior kicking the bright red rival with white crescent slashes!
import { useEffect, useRef } from 'react';
import { AnimationManager } from '../engine/animationManager';
import { createFighterPose, GameCanvasRenderer, lerpPose } from '../engine/gameCanvasRenderer';

export function HomeArenaCanvas({ reducedMotion = false, quality = 'high' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new GameCanvasRenderer(canvas);
    renderer.setArena('forest');
    const anim = new AnimationManager();
    anim.setPreferences(quality, reducedMotion);

    const player = {
      xNorm: 0.28,
      homeX: 0.28,
      vx: 0,
      jumpOffset: 0,
      rotation: 0,
      squashX: 1,
      squashY: 1,
      state: 'idle',
      hitFlash: 0,
      scale: 1.15,
      pose: createFighterPose(),
      colors: { primary: '#0b0e14', glow: '#00e5ff', visor: '#00e5ff', cape: '#e11d48' },
      weaponStyle: 'katana',
      weaponGlow: '#e2e8f0',
    };

    const enemy = {
      xNorm: 0.72,
      homeX: 0.72,
      vx: 0,
      jumpOffset: 0,
      rotation: 0,
      squashX: 1,
      squashY: 1,
      state: 'idle',
      hitFlash: 0,
      scale: 1.15,
      weapon: 'fists',
      headgear: 'none',
      isBoss: false,
      colors: { primary: '#ef233c', glow: '#ff6b7a', visor: '#ffffff', cape: '#b91c1c' },
      pose: createFighterPose(),
      warningActive: false,
      isSpecialWarning: false,
    };

    let timer = 0.8;
    let phase = 0;
    let last = performance.now();
    let raf = null;

    const onResize = () => renderer.resize();
    window.addEventListener('resize', onResize);

    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      anim.update(dt);

      if (!reducedMotion) {
        timer -= dt;
        if (timer <= 0) {
          phase = (phase + 1) % 4;
          if (phase === 0) {
            player.state = 'kick';
            player.xNorm = 0.44;
            enemy.state = 'hit';
            enemy.hitFlash = 0.14;
            enemy.xNorm = 0.62;
            anim.spawnSlash(renderer.width * 0.52, renderer.height * 0.62, 1, '#ffffff', 72, 14);
            anim.spawnSparks(renderer.width * 0.56, renderer.height * 0.6, '#ffffff', 12, 230);
            timer = 1.2;
          } else if (phase === 1) {
            enemy.state = 'punch';
            enemy.xNorm = 0.54;
            player.state = 'block';
            player.xNorm = 0.4;
            anim.spawnSlash(renderer.width * 0.46, renderer.height * 0.6, -1, '#ffffff', 52, 10);
            anim.spawnSparks(renderer.width * 0.46, renderer.height * 0.6, '#fde047', 10, 220);
            timer = 1.25;
          } else if (phase === 2) {
            player.state = 'flying_kick';
            player.xNorm = 0.46;
            player.jumpOffset = -36;
            enemy.state = 'knockback';
            enemy.hitFlash = 0.16;
            enemy.xNorm = 0.68;
            anim.spawnSlash(renderer.width * 0.56, renderer.height * 0.55, 1, '#ffffff', 84, 16);
            anim.spawnShockwave(renderer.width * 0.56, renderer.height * 0.58, '#ffffff', 95, 4);
            timer = 1.35;
          } else {
            player.state = 'idle';
            enemy.state = 'idle';
            timer = 1.4;
          }
        }
      }

      if (player.hitFlash > 0) player.hitFlash -= dt;
      if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
      player.xNorm += (player.homeX - player.xNorm) * Math.min(1, dt * 3.2);
      player.jumpOffset += (0 - player.jumpOffset) * Math.min(1, dt * 5);
      enemy.xNorm += (enemy.homeX - enemy.xNorm) * Math.min(1, dt * 3.2);

      lerpPose(player.pose, player.state, dt * 11, renderer.time);
      lerpPose(enemy.pose, enemy.state, dt * 11, renderer.time);

      renderer.render({ dt: reducedMotion ? dt * 0.25 : dt, player, enemy, anim, quality, combo: 8 });
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('resize', onResize);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [reducedMotion, quality]);

  return <canvas ref={canvasRef} className="home-canvas-bg" aria-hidden="true" />;
}
