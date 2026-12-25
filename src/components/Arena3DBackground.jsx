// Real Three.js 3D Interactive Futuristic Fighting Stadium Background.
// Renders elevated 3D arena platform, glowing neon rims, stadium arches, rotating holo rings,
// distant 3D skyline, dynamic spotlights, floating 3D sparks/dust particles, and reactive camera.
// Falls back cleanly via CSS when WebGL is unavailable or animation quality is "low".

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const STADIUM_PALETTES = {
  forest: {
    sky: 0x071a1e,
    fog: 0x081c20,
    primary: 0x00e5ff,
    secondary: 0x22c55e,
    accent: 0xa855f7,
    floor: 0x091318,
    rim: 0x34d399,
    building: 0x0c1f24,
  },
  sunset: {
    sky: 0x1e0e18,
    fog: 0x241019,
    primary: 0xfb923c,
    secondary: 0xa855f7,
    accent: 0xfacc15,
    floor: 0x140b12,
    rim: 0xf97316,
    building: 0x241320,
  },
  ruins: {
    sky: 0x08191e,
    fog: 0x0b1f26,
    primary: 0x2dd4bf,
    secondary: 0x38bdf8,
    accent: 0x94a3b8,
    floor: 0x0b151a,
    rim: 0x5eead4,
    building: 0x11242b,
  },
  castle: {
    sky: 0x0d0821,
    fog: 0x110a2a,
    primary: 0xa855f7,
    secondary: 0x3b82f6,
    accent: 0xf43f5e,
    floor: 0x0c091a,
    rim: 0xc084fc,
    building: 0x160f30,
  },
  volcano: {
    sky: 0x1c0508,
    fog: 0x24070b,
    primary: 0xff3366,
    secondary: 0xf97316,
    accent: 0xfacc15,
    floor: 0x140507,
    rim: 0xff4d6d,
    building: 0x240b0e,
  },
};

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

export function Arena3DBackground({
  arenaKey = 'forest',
  isBoss = false,
  isElite = false,
  isLegendary = false,
  quality = 'high',
  reducedMotion = false,
  pulseKey = 0,
  onFallbackChange,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({ pulse: 0, shake: 0, isBoss, isElite, isLegendary, arenaKey });
  const [contextLost, setContextLost] = useState(false);
  const webglOk = useMemo(() => quality !== 'low' && !contextLost && canUseWebGL(), [quality, contextLost]);

  useEffect(() => {
    onFallbackChange?.(!webglOk);
  }, [webglOk, onFallbackChange]);

  useEffect(() => {
    stateRef.current.isBoss = isBoss;
    stateRef.current.isElite = isElite;
    stateRef.current.isLegendary = isLegendary;
    stateRef.current.arenaKey = arenaKey;
  }, [arenaKey, isBoss, isElite, isLegendary]);

  // Camera kick & energy surge on big attacks / crits / specials
  useEffect(() => {
    if (pulseKey > 0) {
      stateRef.current.pulse = 1;
      stateRef.current.shake = isBoss || isLegendary ? 0.32 : 0.18;
    }
  }, [pulseKey, isBoss, isLegendary]);

  useEffect(() => {
    if (!webglOk || !mountRef.current) return;
    const container = mountRef.current;

    const palette = STADIUM_PALETTES[arenaKey] || STADIUM_PALETTES.forest;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.sky);
    scene.fog = new THREE.FogExp2(palette.fog, 0.026);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    camera.position.set(0, 4.1, 14.2);
    camera.lookAt(0, 1.25, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: quality === 'high',
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setContextLost(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.25));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // ===== LIGHTING =====
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(palette.primary, 0x050712, 0.65);
    scene.add(hemi);

    const leftSpot = new THREE.SpotLight(0x00e5ff, 34, 42, Math.PI / 5, 0.5, 1.2);
    leftSpot.position.set(-9, 12, 6);
    leftSpot.target.position.set(-2.5, 0, 0);
    scene.add(leftSpot, leftSpot.target);

    const rightSpot = new THREE.SpotLight(isLegendary ? 0xfacc15 : isBoss ? 0xff3366 : palette.secondary, 36, 42, Math.PI / 5, 0.5, 1.2);
    rightSpot.position.set(9, 12, 6);
    rightSpot.target.position.set(2.5, 0, 0);
    scene.add(rightSpot, rightSpot.target);

    const centerRim = new THREE.PointLight(palette.accent, 18, 28);
    centerRim.position.set(0, 6, -8);
    scene.add(centerRim);

    // ===== 3D ELEVATED FIGHTING PLATFORM =====
    const platformGeo = new THREE.BoxGeometry(19, 1.4, 8.6);
    const platformMat = new THREE.MeshStandardMaterial({
      color: palette.floor,
      metalness: 0.72,
      roughness: 0.24,
    });
    const platform = new THREE.Mesh(platformGeo, platformMat);
    platform.position.set(0, -1.55, 0);
    scene.add(platform);

    // Glossy glowing perspective floor grid
    const grid = new THREE.GridHelper(22, 22, palette.primary, palette.secondary);
    grid.position.set(0, -0.84, 0);
    grid.material.opacity = 0.28;
    grid.material.transparent = true;
    scene.add(grid);

    // Glowing front neon rim strip on stage lip
    const rimGeo = new THREE.BoxGeometry(19.2, 0.14, 0.22);
    const rimMat = new THREE.MeshBasicMaterial({ color: isLegendary ? 0xfacc15 : isBoss ? 0xff3366 : palette.rim });
    const frontRim = new THREE.Mesh(rimGeo, rimMat);
    frontRim.position.set(0, -0.86, 4.35);
    scene.add(frontRim);

    // Central pulsing holographic battle ring
    const ringGeo = new THREE.RingGeometry(2.6, 2.86, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: palette.primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.52,
    });
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(0, -0.83, 0);
    scene.add(floorRing);

    // ===== TOWERING STADIUM ARCHES & HOLOGRAPHIC RINGS =====
    const archGroup = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({
      color: palette.building,
      metalness: 0.65,
      roughness: 0.35,
    });
    const neonMat = new THREE.MeshBasicMaterial({ color: palette.primary });
    const altNeonMat = new THREE.MeshBasicMaterial({ color: isBoss || isLegendary ? 0xff3366 : palette.accent });

    [-10.2, 10.2].forEach((px, idx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 13, 1.4), pillarMat);
      pillar.position.set(px, 4.2, -5.2);
      pillar.rotation.z = idx === 0 ? -0.14 : 0.14;
      archGroup.add(pillar);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 11.8, 0.2), idx === 0 ? neonMat : altNeonMat);
      strip.position.set(px + (idx === 0 ? 0.55 : -0.55), 4.2, -4.45);
      strip.rotation.z = idx === 0 ? -0.14 : 0.14;
      archGroup.add(strip);
    });

    // Overhead bridge truss
    const truss = new THREE.Mesh(new THREE.BoxGeometry(20, 0.75, 1.1), pillarMat);
    truss.position.set(0, 9.6, -5.4);
    archGroup.add(truss);
    scene.add(archGroup);

    // Giant rotating background holographic torus portal
    const torusMat = new THREE.MeshBasicMaterial({
      color: isLegendary ? 0xfacc15 : isBoss ? 0xff3366 : palette.primary,
      wireframe: true,
      transparent: true,
      opacity: isBoss || isLegendary ? 0.36 : 0.22,
    });
    const holoTorus = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 10, 48), torusMat);
    holoTorus.position.set(0, 3.2, -13);
    scene.add(holoTorus);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.08, 8, 40),
      new THREE.MeshBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.42 })
    );
    innerRing.position.set(0, 3.2, -12.6);
    scene.add(innerRing);

    // ===== DISTANT 3D FUTURISTIC CITY SKYLINE =====
    const cityGroup = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({
      color: palette.building,
      roughness: 0.65,
      metalness: 0.45,
    });
    const winMatA = new THREE.MeshBasicMaterial({ color: palette.primary });
    const winMatB = new THREE.MeshBasicMaterial({ color: palette.accent });
    for (let i = 0; i < 26; i++) {
      const bw = 1.6 + ((i * 19) % 10) * 0.22;
      const bh = 6 + ((i * 37) % 14);
      const bd = 1.8 + ((i * 13) % 8) * 0.25;
      const x = -28 + i * 2.25 + ((i * 7) % 3) * 0.4;
      const z = -22 - ((i * 29) % 16);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
      mesh.position.set(x, bh * 0.5 - 3, z);
      cityGroup.add(mesh);

      if (i % 2 === 0) {
        const edge = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, bh * 0.85, 0.09),
          i % 4 === 0 ? winMatA : winMatB
        );
        edge.position.set(x + bw * 0.48, bh * 0.5 - 3, z + bd * 0.52);
        cityGroup.add(edge);
      }
    }
    scene.add(cityGroup);

    // ===== 3D FLOATING SPARKS / DUST / SMOKE PARTICLES =====
    const pCount = quality === 'high' ? 240 : 120;
    const pPos = new Float32Array(pCount * 3);
    const pVel = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 32;
      pPos[i * 3 + 1] = Math.random() * 12 - 1;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 4;
      pVel[i] = 0.4 + Math.random() * 1.4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: isLegendary ? 0xfacc15 : isBoss ? 0xff6b6b : palette.primary,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ===== RESIZE HANDLER =====
    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // ===== 60 FPS RENDER LOOP =====
    let raf = null;
    let last = performance.now();
    let elapsed = 0;

    const animate = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!reducedMotion) elapsed += dt;

      const s = stateRef.current;
      s.pulse = Math.max(0, s.pulse - dt * 2.6);
      s.shake = Math.max(0, s.shake - dt * 3.0);

      const speedMult = s.isLegendary ? 2.1 : s.isBoss ? 1.65 : s.isElite ? 1.3 : 1.0;

      // Rotate stadium holographic rings & pulse center floor ring
      holoTorus.rotation.z = elapsed * 0.22 * speedMult;
      innerRing.rotation.z = -elapsed * 0.36 * speedMult;
      const ringScale = 1 + Math.sin(elapsed * 2.6 * speedMult) * 0.04 + s.pulse * 0.14;
      floorRing.scale.set(ringScale, ringScale, 1);
      ringMat.opacity = 0.42 + s.pulse * 0.38;

      // Sweeping dynamic fighter spotlights
      leftSpot.position.x = -8 + Math.sin(elapsed * 0.9) * 2.2;
      rightSpot.position.x = 8 + Math.cos(elapsed * 0.95) * 2.2;
      centerRim.intensity = 16 + s.pulse * 24 + Math.sin(elapsed * 3) * 3;

      // Rising floating 3D sparks / embers
      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += pVel[i] * dt * speedMult * (1 + s.pulse * 1.4);
        if (arr[i * 3 + 1] > 11.5) {
          arr[i * 3 + 1] = -0.8;
          arr[i * 3] = (Math.random() - 0.5) * 32;
        }
      }
      pGeo.attributes.position.needsUpdate = true;

      // Smooth reactive camera drift + punch zoom + impact shake
      const shakeAmt = reducedMotion ? 0 : s.shake * 0.38;
      const targetZ = 14.2 - s.pulse * 1.35 - (s.isBoss ? 0.5 : 0);
      camera.position.x = Math.sin(elapsed * 0.4) * 0.75 + (Math.random() * 2 - 1) * shakeAmt;
      camera.position.y = 4.1 + Math.cos(elapsed * 0.35) * 0.2 + (Math.random() * 2 - 1) * shakeAmt;
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 6);
      camera.lookAt(0, 1.25, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      ro.disconnect();
      pGeo.dispose();
      pMat.dispose();
      platformGeo.dispose();
      platformMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglOk, arenaKey, isBoss, isElite, isLegendary, quality, reducedMotion, onFallbackChange]);

  if (!webglOk) {
    return (
      <div
        className={`arena-3d-fallback theme-${arenaKey}`}
        aria-hidden="true"
      />
    );
  }

  return <div ref={mountRef} className="arena-3d-layer" aria-hidden="true" />;
}
