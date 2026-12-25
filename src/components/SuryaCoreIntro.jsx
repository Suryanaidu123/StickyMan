// Cinematic 3D Stickman Warrior Intro for TYPING WARRIOR
// Sample-accurately synchronized with our original 16.4s stereo Hollywood soundtrack & SFX stems:
//   0–3s  : Mystery (dark atmospheric rumble, heartbeat, arena reveal)
//   3–6s  : Warrior Entry (jump-in, massive landing impact at 4.45s, energy charge)
//   6–10s : Fighting Sequence (jab/cross/hook 6.20/6.52/6.82s, flying kick 7.25s,
//           360 spin 7.90s, slow-mo musical freeze 8.55–9.15s, explosive Katana Slash 9.20s)
//   10–13s: Original TYPING WARRIOR Logo Reveal (assembly clangs + massive hit at 10.35s)
//   13–15s: Final Climax — exact creator credit: PRESENTED BY / SURYA CORE (hit at 13.05s)
//   15–16.4s: Seamless fade into homepage while lush reverb tail finishes smoothly!

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { audioManager } from '../engine/audioManager';

const INTRO_VISUAL_END_S = 15.65;
const INTRO_FADE_START_S = 14.95;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutQuad = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

function createSoftTexture(innerRgba, outerRgba) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.55, outerRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createOutlinedCapsule(radius, length, blackMat, outlineMat) {
  const group = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(radius, length, 8, 16);
  const core = new THREE.Mesh(geo, blackMat);
  const outline = new THREE.Mesh(geo, outlineMat);
  outline.scale.set(1.22, 1.07, 1.22);
  group.add(core, outline);
  return group;
}

function buildStickmanWarrior() {
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x070a12,
    roughness: 0.42,
    metalness: 0.25,
  });
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    side: THREE.BackSide,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff1e4d,
    emissive: 0x990a2a,
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.55, 0);
  root.add(pelvis);

  const torsoPivot = new THREE.Group();
  pelvis.add(torsoPivot);
  const torsoMesh = createOutlinedCapsule(0.16, 0.72, blackMat, outlineMat);
  torsoMesh.position.y = 0.52;
  torsoPivot.add(torsoMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0);
  torsoPivot.add(headPivot);

  const headGeo = new THREE.SphereGeometry(0.32, 24, 24);
  const headCore = new THREE.Mesh(headGeo, blackMat);
  const headOutline = new THREE.Mesh(headGeo, outlineMat);
  headOutline.scale.setScalar(1.13);
  headPivot.add(headCore, headOutline);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.042, 10, 32), crimsonMat);
  headband.rotation.x = Math.PI / 2 - 0.14;
  headband.position.y = 0.08;
  headPivot.add(headband);

  const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.08), eyeMat);
  eyeVisor.position.set(0.22, 0.02, 0.09);
  eyeVisor.rotation.y = -0.35;
  eyeVisor.rotation.z = -0.18;
  headPivot.add(eyeVisor);

  const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.025), crimsonMat);
  ribbonA.position.set(-0.62, 0.12, -0.04);
  const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.075, 0.025), crimsonMat);
  ribbonB.position.set(-0.56, 0.01, 0.05);
  headPivot.add(ribbonA, ribbonB);

  function makeLimb(rUpper, lUpper, rLower, lLower) {
    const hip = new THREE.Group();
    const upper = createOutlinedCapsule(rUpper, lUpper, blackMat, outlineMat);
    upper.position.y = -lUpper / 2 - rUpper * 0.5;
    hip.add(upper);

    const knee = new THREE.Group();
    knee.position.y = -(lUpper + rUpper);
    hip.add(knee);

    const lower = createOutlinedCapsule(rLower, lLower, blackMat, outlineMat);
    lower.position.y = -lLower / 2 - rLower * 0.5;
    knee.add(lower);

    return { hip, knee };
  }

  const leftArm = makeLimb(0.095, 0.42, 0.082, 0.42);
  leftArm.hip.position.set(-0.08, 0.88, -0.2);
  torsoPivot.add(leftArm.hip);

  const rightArm = makeLimb(0.095, 0.42, 0.082, 0.42);
  rightArm.hip.position.set(0.08, 0.88, 0.2);
  torsoPivot.add(rightArm.hip);

  const leftLeg = makeLimb(0.11, 0.5, 0.095, 0.52);
  leftLeg.hip.position.set(-0.06, 0.04, -0.14);
  pelvis.add(leftLeg.hip);

  const rightLeg = makeLimb(0.11, 0.5, 0.095, 0.52);
  rightLeg.hip.position.set(0.06, 0.04, 0.14);
  pelvis.add(rightLeg.hip);

  // Katana attached to right forearm
  const katanaGroup = new THREE.Group();
  katanaGroup.position.set(0, -0.52, 0);
  katanaGroup.rotation.z = Math.PI * 0.52;
  rightArm.knee.add(katanaGroup);

  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.035, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.7 })
  );
  hilt.position.y = -0.14;
  const tsuba = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.22, emissive: 0x6b4f00, emissiveIntensity: 0.45 })
  );
  tsuba.position.y = 0.06;

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.12,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.05, 0.022), bladeMat);
  blade.position.y = 1.1;
  const bladeEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 2.05, 0.028),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  bladeEdge.position.set(0.03, 1.1, 0);
  katanaGroup.add(hilt, tsuba, blade, bladeEdge);
  katanaGroup.visible = false;

  return {
    root,
    pelvis,
    torsoPivot,
    headPivot,
    ribbonA,
    ribbonB,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    katanaGroup,
    bladeMat,
  };
}

function setPose(w, pose) {
  w.pelvis.position.y = pose.pelvisY ?? 1.55;
  w.pelvis.rotation.set(pose.pelvisRx ?? 0, pose.pelvisRy ?? 0, pose.pelvisRz ?? 0);
  w.torsoPivot.rotation.set(pose.torsoRx ?? 0, pose.torsoRy ?? 0, pose.torsoRz ?? 0);
  w.headPivot.rotation.set(pose.headRx ?? 0, pose.headRy ?? 0, pose.headRz ?? 0);
  w.leftArm.hip.rotation.set(pose.laRx ?? 0, 0, pose.laRz ?? -0.25);
  w.leftArm.knee.rotation.set(pose.leRx ?? 0, 0, pose.leRz ?? 0.35);
  w.rightArm.hip.rotation.set(pose.raRx ?? 0, 0, pose.raRz ?? 0.25);
  w.rightArm.knee.rotation.set(pose.reRx ?? 0, 0, pose.reRz ?? 0.35);
  w.leftLeg.hip.rotation.set(pose.llRx ?? 0, 0, pose.llRz ?? -0.22);
  w.leftLeg.knee.rotation.set(pose.lkRx ?? 0, 0, pose.lkRz ?? -0.15);
  w.rightLeg.hip.rotation.set(pose.rlRx ?? 0, 0, pose.rlRz ?? 0.22);
  w.rightLeg.knee.rotation.set(pose.rkRx ?? 0, 0, pose.rkRz ?? -0.15);
}

function blendPose(a, b, t) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const out = {};
  for (const k of keys) {
    out[k] = lerp(a[k] ?? (k === 'pelvisY' ? 1.55 : 0), b[k] ?? (k === 'pelvisY' ? 1.55 : 0), t);
  }
  return out;
}

const POSES = {
  airborneDrop: {
    pelvisY: 1.55, torsoRz: -0.35,
    laRz: -1.1, leRz: 0.9, raRz: 0.9, reRz: 0.8,
    llRz: -0.85, lkRz: -1.35, rlRz: 0.65, rkRz: -1.25,
  },
  superheroLand: {
    pelvisY: 0.92, torsoRz: -0.62, headRz: 0.45,
    laRz: -0.45, leRz: 0.2, raRz: 1.1, reRz: 0.35,
    llRz: -0.9, lkRz: -1.25, rlRz: 0.95, rkRz: -1.2,
  },
  powerCharge: {
    pelvisY: 1.15, torsoRz: -0.12, headRz: 0.1,
    laRz: -0.95, leRz: 1.15, raRz: 0.95, reRz: 1.15,
    llRz: -0.62, lkRz: -0.58, rlRz: 0.62, rkRz: -0.58,
  },
  jab: {
    pelvisY: 1.48, torsoRy: 0.35, torsoRz: -0.22,
    laRz: 1.48, leRz: 0.12, raRz: -0.35, reRz: 1.4,
    llRz: -0.45, lkRz: -0.2, rlRz: 0.42, rkRz: -0.18,
  },
  cross: {
    pelvisY: 1.45, torsoRy: -0.42, torsoRz: -0.32,
    laRz: -0.55, leRz: 1.45, raRz: 1.55, reRz: 0.08,
    llRz: -0.58, lkRz: -0.28, rlRz: 0.52, rkRz: -0.2,
  },
  hook: {
    pelvisY: 1.4, torsoRy: 0.55, torsoRz: -0.28,
    laRz: 1.62, leRz: 0.72, raRz: -0.45, reRz: 1.2,
    llRz: -0.52, lkRz: -0.25, rlRz: 0.48, rkRz: -0.22,
  },
  flyingKick: {
    pelvisY: 1.55, torsoRz: 0.58, headRz: -0.38,
    laRz: -1.25, leRz: 0.6, raRz: -0.85, reRz: 0.9,
    llRz: -0.9, lkRz: -1.55, rlRz: 1.48, rkRz: 0.05,
  },
  spinKick: {
    pelvisY: 1.58, torsoRz: 0.38,
    laRz: -1.45, leRz: 0.3, raRz: 1.1, reRz: 0.45,
    llRz: -0.2, lkRz: -0.3, rlRz: 1.62, rkRz: 0.02,
  },
  katanaWindup: {
    pelvisY: 1.25, torsoRy: -0.65, torsoRz: 0.18,
    laRz: 0.45, leRz: 0.95, raRz: 2.35, reRz: 0.35,
    llRz: -0.58, lkRz: -0.55, rlRz: 0.52, rkRz: -0.45,
  },
  katanaSlash: {
    pelvisY: 1.18, torsoRy: 0.72, torsoRz: -0.55, headRz: 0.38,
    laRz: -1.05, leRz: 0.45, raRz: 1.18, reRz: 0.05,
    llRz: -0.8, lkRz: -0.45, rlRz: 0.78, rkRz: -0.5,
  },
  heroicStance: {
    pelvisY: 1.32, torsoRy: 0.18, torsoRz: -0.18, headRz: 0.14,
    laRz: -0.68, leRz: 0.88, raRz: 0.72, reRz: 0.38,
    llRz: -0.55, lkRz: -0.35, rlRz: 0.52, rkRz: -0.38,
  },
};

export function SuryaCoreIntro({ onFinish, reducedMotion = false, settings, onUpdateSettings }) {
  const mountRef = useRef(null);
  const finishedRef = useRef(false);
  const [phase, setPhase] = useState(reducedMotion ? 3 : 0);
  const [flash, setFlash] = useState(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const muted = Boolean(settings?.musicMuted);
  const introMusicVol = settings?.introMusicVolume ?? 0.85;
  const sfxVol = settings?.sfxVolume ?? 0.72;

  const updateAudioSetting = (patch) => {
    if (!onUpdateSettings || !settings) return;
    onUpdateSettings({ ...settings, ...patch });
  };

  const handleFinish = useCallback((skipped = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    // On Skip, smoothly fade intro soundtrack out; on natural finish, let the reverb tail decay cleanly!
    if (skipped) {
      audioManager.stopIntroAudio(0.45);
    }
    onFinish?.();
  }, [onFinish]);

  const handleReplay = useCallback(() => {
    finishedRef.current = false;
    setFlash(0);
    setPhase(reducedMotion ? 3 : 0);
    setAudioBlocked(false);
    setReplayKey((k) => k + 1);
  }, [reducedMotion]);

  const handleEnableSound = useCallback(async () => {
    audioManager.unlock();
    setAudioBlocked(false);
    handleReplay();
  }, [handleReplay]);

  // Start offline-bundled stereo soundtrack & SFX stem on mount / replay
  useEffect(() => {
    let active = true;
    audioManager.startIntroAudio().then((res) => {
      if (!active) return;
      setAudioBlocked(Boolean(res.blocked));
    });
    return () => {
      active = false;
    };
  }, [replayKey]);

  // Reduced-motion short reveal
  useEffect(() => {
    if (!reducedMotion) return;
    const t1 = setTimeout(() => setPhase(4), 1600);
    const t2 = setTimeout(() => setPhase(5), 3400);
    const t3 = setTimeout(() => handleFinish(true), 4000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [reducedMotion, replayKey, handleFinish]);

  // Genuine Three.js 3D Arena + Articulated Stickman synchronized to the 16.4s AudioContext clock!
  useEffect(() => {
    if (reducedMotion || !mountRef.current) return;
    const container = mountRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040a);
    scene.fog = new THREE.FogExp2(0x02040a, 0.046);

    const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 120);
    camera.position.set(0, 2.8, 12.6);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    // Dramatic Arena Lighting
    const ambLight = new THREE.AmbientLight(0x1e293b, 0.85);
    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.25);
    keyLight.position.set(4, 9, 6);
    const rimCyan = new THREE.PointLight(0x00e5ff, 6.8, 22);
    rimCyan.position.set(-4.5, 4.2, -3.5);
    const rimCrimson = new THREE.PointLight(0xff2050, 7.6, 24);
    rimCrimson.position.set(4.5, 3.6, -2.5);
    const floorGlow = new THREE.PointLight(0x0ea5e9, 3.0, 16);
    floorGlow.position.set(0, 0.6, 1.5);
    scene.add(ambLight, keyLight, rimCyan, rimCrimson, floorGlow);

    // Arena Floor & Glowing Rings
    const floorGeo = new THREE.CircleGeometry(18, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x050914,
      metalness: 0.72,
      roughness: 0.28,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(32, 32, 0x00e5ff, 0x13223b);
    grid.position.y = 0.01;
    grid.material.transparent = true;
    grid.material.opacity = 0.34;
    scene.add(grid);

    const arenaRim = new THREE.Mesh(
      new THREE.RingGeometry(4.9, 5.15, 72),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    arenaRim.rotation.x = -Math.PI / 2;
    arenaRim.position.y = 0.025;
    scene.add(arenaRim);

    const arenaOuterRim = new THREE.Mesh(
      new THREE.RingGeometry(6.8, 6.95, 72),
      new THREE.MeshBasicMaterial({ color: 0xff2b55, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    arenaOuterRim.rotation.x = -Math.PI / 2;
    arenaOuterRim.position.y = 0.022;
    scene.add(arenaOuterRim);

    // Volumetric Spotlights
    const coneGeo = new THREE.ConeGeometry(3.2, 13, 32, 1, true);
    const spotLeft = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    spotLeft.position.set(-4.2, 5.8, -1.8);
    spotLeft.rotation.z = -0.34;

    const spotRight = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff2050,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    spotRight.position.set(4.2, 5.8, -1.8);
    spotRight.rotation.z = 0.34;
    scene.add(spotLeft, spotRight);

    // Drifting Mist Sprites
    const smokeTex = createSoftTexture('rgba(100,150,220,0.22)', 'rgba(15,23,42,0.08)');
    const smokePlanes = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 4.2), mat);
      m.position.set((Math.random() - 0.5) * 16, 0.8 + Math.random() * 2.2, -5.5 + Math.random() * 6);
      m.userData.speed = 0.28 + Math.random() * 0.35;
      m.userData.dir = i % 2 === 0 ? 1 : -1;
      scene.add(m);
      smokePlanes.push(m);
    }

    // Energy Charge Aura Halo around Warrior (lights up 5.0–5.95s & 8.55–9.18s!)
    const auraTex = createSoftTexture('rgba(0,240,255,0.6)', 'rgba(255,32,80,0.12)');
    const auraMat = new THREE.SpriteMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraSprite = new THREE.Sprite(auraMat);
    auraSprite.scale.set(3.8, 3.8, 1);
    scene.add(auraSprite);

    // Shockwave Ground Ring
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.08, 48), shockMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.y = 0.05;
    scene.add(shockRing);

    // Dramatic 3D Crescent Katana / Kick Slash Wave
    const slashGeo = new THREE.TorusGeometry(2.75, 0.24, 12, 48, Math.PI * 1.18);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const slashMesh = new THREE.Mesh(slashGeo, slashMat);
    const slashOuter = new THREE.Mesh(
      new THREE.TorusGeometry(2.96, 0.36, 12, 48, Math.PI * 1.24),
      new THREE.MeshBasicMaterial({
        color: 0xff2050,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    scene.add(slashMesh, slashOuter);

    // Articulated 3D Stickman Warrior
    const warrior = buildStickmanWarrior();
    warrior.root.position.set(-5.2, 7.2, 0);
    scene.add(warrior.root);

    // Ambient Floating Embers
    const ambientCount = 240;
    const ambPos = new Float32Array(ambientCount * 3);
    const ambCol = new Float32Array(ambientCount * 3);
    const palette = [new THREE.Color(0x00e5ff), new THREE.Color(0xff2b55), new THREE.Color(0xf8fafc), new THREE.Color(0xfacc15)];
    for (let i = 0; i < ambientCount; i++) {
      ambPos[i * 3] = (Math.random() - 0.5) * 24;
      ambPos[i * 3 + 1] = Math.random() * 10;
      ambPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
      const c = palette[i % palette.length];
      ambCol[i * 3] = c.r;
      ambCol[i * 3 + 1] = c.g;
      ambCol[i * 3 + 2] = c.b;
    }
    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
    ambGeo.setAttribute('color', new THREE.BufferAttribute(ambCol, 3));
    const ambMat = new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(ambGeo, ambMat);
    scene.add(embers);

    // Dynamic Impact Spark Bursts
    const burstCount = 100;
    const burstPos = new Float32Array(burstCount * 3);
    const burstVel = Array.from({ length: burstCount }, () => new THREE.Vector3());
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.24,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    scene.add(burstPoints);

    let burstLife = 0;
    const triggerBurst = (x, y, z, colorHex = 0x00e5ff, speed = 8.0) => {
      burstMat.color.setHex(colorHex);
      burstLife = 1.0;
      const arr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.35) * Math.PI;
        const spd = (0.35 + Math.random() * 0.85) * speed;
        burstVel[i].set(
          Math.cos(theta) * Math.cos(phi) * spd,
          Math.abs(Math.sin(phi)) * spd + 1.4,
          Math.sin(theta) * Math.cos(phi) * spd * 0.7
        );
      }
      burstGeo.attributes.position.needsUpdate = true;
    };

    const flashTimers = [];
    const pulseFlash = (strength = 0.7, ms = 150) => {
      setFlash(strength);
      flashTimers.push(setTimeout(() => setFlash(0), ms));
    };

    const flags = {
      pEntry: false, land: false, p1: false, p2: false, p3: false,
      kick: false, spin: false, slash: false, heroic: false, logo: false, surya: false, fade: false,
    };
    let shake = 0;
    let shockLife = 0;
    let slashLife = 0;

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let raf = null;
    let lastNow = performance.now();
    let fallbackElapsed = 0;

    const loop = (now) => {
      const rawDt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      fallbackElapsed += rawDt;

      // Lock choreography strictly to the live Web Audio clock when running!
      const audioTime = audioManager.getIntroElapsed();
      const elapsed = audioTime !== null ? audioTime : fallbackElapsed;

      // ===== 0–3s: MYSTERY — heartbeat light pulses & spotlight reveal =====
      const reveal = easeOutCubic(elapsed / 2.6);
      const hbPulse =
        elapsed < 3.0
          ? Math.max(
              0,
              Math.exp(-Math.pow((elapsed - 0.35) * 9, 2)),
              Math.exp(-Math.pow((elapsed - 1.35) * 9, 2)),
              Math.exp(-Math.pow((elapsed - 2.25) * 9, 2))
            )
          : 0;
      spotLeft.material.opacity = lerp(0.01, 0.14, reveal) + hbPulse * 0.08;
      spotRight.material.opacity = lerp(0.01, 0.14, reveal) + hbPulse * 0.08;
      spotLeft.rotation.z = -0.34 + Math.sin(elapsed * 0.55) * 0.14;
      spotRight.rotation.z = 0.34 + Math.cos(elapsed * 0.5) * 0.14;

      arenaRim.rotation.z = elapsed * 0.25;
      arenaOuterRim.rotation.z = -elapsed * 0.18;

      for (const sm of smokePlanes) {
        sm.position.x += sm.userData.speed * sm.userData.dir * rawDt;
        if (sm.position.x > 10) sm.position.x = -10;
        if (sm.position.x < -10) sm.position.x = 10;
      }

      const eArr = ambGeo.attributes.position.array;
      for (let i = 0; i < ambientCount; i++) {
        eArr[i * 3 + 1] += (0.45 + (i % 5) * 0.18) * rawDt;
        if (eArr[i * 3 + 1] > 10) eArr[i * 3 + 1] = 0.1;
      }
      ambGeo.attributes.position.needsUpdate = true;

      warrior.ribbonA.rotation.z = 0.18 + Math.sin(elapsed * 14) * 0.22;
      warrior.ribbonB.rotation.z = -0.14 + Math.cos(elapsed * 12) * 0.26;

      let targetCamPos = new THREE.Vector3(0, 2.7, 12.2);
      let targetLook = new THREE.Vector3(0, 1.5, 0);
      auraMat.opacity = Math.max(0, auraMat.opacity - rawDt * 2.5);

      if (elapsed < 3.45) {
        // 0–3.45s: Mystery reveal + building drums before jump!
        warrior.root.visible = false;
        targetCamPos.set(Math.sin(elapsed * 0.45) * 2.1, 3.0 - elapsed * 0.18, 13.6 - elapsed * 0.72);
        if (elapsed >= 3.0 && !flags.pEntry) {
          flags.pEntry = true;
          setPhase(1);
          shockLife = 0.7;
          shockMat.color.setHex(0x00e5ff);
        }
      } else if (elapsed < 4.45) {
        // 3.45–4.45s: Warrior aggressive leaping drop synced to 4.45s landing slam!
        warrior.root.visible = true;
        const t = (elapsed - 3.45) / 1.0;
        const arc = Math.sin(t * Math.PI);
        warrior.root.position.set(lerp(-5.2, -0.35, easeOutCubic(t)), lerp(7.2, 0, easeInOutQuad(t)) + arc * 1.45, 0);
        warrior.root.rotation.y = 0;
        setPose(warrior, POSES.airborneDrop);
        targetCamPos.set(-1.6 + t * 2.3, 2.5, 9.8);
        targetLook.set(warrior.root.position.x * 0.45, warrior.root.position.y + 1.0, 0);
      } else if (elapsed < 5.05) {
        // 4.45–5.05s: MASSIVE LANDING IMPACT + shockwave + camera shake!
        if (!flags.land) {
          flags.land = true;
          shake = 0.68;
          shockLife = 1.0;
          shockMat.color.setHex(0x00e5ff);
          triggerBurst(-0.35, 0.25, 0, 0x00e5ff, 9.5);
          pulseFlash(0.62, 140);
        }
        const t = clamp01((elapsed - 4.45) / 0.45);
        warrior.root.position.set(-0.35, 0, 0);
        warrior.root.scale.set(1 + (1 - t) * 0.18, 1 - (1 - t) * 0.2, 1);
        setPose(warrior, POSES.superheroLand);
        targetCamPos.set(0.7, 1.75, 7.2);
        targetLook.set(-0.2, 1.05, 0);
      } else if (elapsed < 6.0) {
        // 5.05–6.0s: Energy Charging before Fighting Sequence!
        warrior.root.scale.set(1, 1, 1);
        const t = (elapsed - 5.05) / 0.95;
        setPose(warrior, blendPose(POSES.superheroLand, POSES.powerCharge, easeOutCubic(t)));
        auraSprite.position.set(-0.2, 1.85, 0.2);
        auraMat.opacity = 0.22 + t * 0.68;
        const s = 3.2 + Math.sin(elapsed * 26) * 0.35 + t * 1.4;
        auraSprite.scale.set(s, s, 1);
        targetCamPos.set(Math.sin(t * 2.2) * 0.9, 1.95, 6.4 - t * 0.5);
        targetLook.set(-0.15, 1.55, 0);
      } else if (elapsed < 7.05) {
        // 6.0–7.05s: Rapid punch combo (jab 6.20s -> cross 6.52s -> hook 6.82s)
        if (elapsed >= 6.2 && elapsed < 6.52) {
          if (!flags.p1) { flags.p1 = true; triggerBurst(0.95, 2.05, 0.2, 0xffffff, 6.2); shake = 0.25; }
          setPose(warrior, blendPose(POSES.powerCharge, POSES.jab, easeOutCubic((elapsed - 6.2) / 0.16)));
          warrior.root.position.set(lerp(-0.35, 0.15, (elapsed - 6.2) / 0.32), 0, 0);
        } else if (elapsed >= 6.52 && elapsed < 6.82) {
          if (!flags.p2) { flags.p2 = true; triggerBurst(1.25, 2.15, 0.2, 0x00e5ff, 6.8); shake = 0.3; }
          setPose(warrior, blendPose(POSES.jab, POSES.cross, easeOutCubic((elapsed - 6.52) / 0.16)));
          warrior.root.position.set(lerp(0.15, 0.55, (elapsed - 6.52) / 0.3), 0, 0);
        } else if (elapsed >= 6.82) {
          if (!flags.p3) { flags.p3 = true; triggerBurst(1.5, 2.2, 0.2, 0xff2b55, 7.6); shake = 0.34; }
          setPose(warrior, blendPose(POSES.cross, POSES.hook, easeOutCubic((elapsed - 6.82) / 0.16)));
          warrior.root.position.set(lerp(0.55, 0.85, (elapsed - 6.82) / 0.24), 0, 0);
        } else {
          setPose(warrior, POSES.powerCharge);
        }
        targetCamPos.set(1.25, 2.0, 6.6);
        targetLook.set(0.45, 1.75, 0);
      } else if (elapsed < 7.75) {
        // 7.05–7.75s: High Flying Kick + knockback boom at 7.25s!
        if (!flags.kick && elapsed >= 7.25) {
          flags.kick = true;
          slashLife = 0.92;
          slashMesh.position.set(1.2, 2.05, 0.25);
          slashMesh.rotation.set(0.2, 0.22, -0.5);
          slashOuter.material.color.setHex(0x00e5ff);
          slashOuter.position.copy(slashMesh.position);
          slashOuter.rotation.copy(slashMesh.rotation);
          triggerBurst(1.55, 2.05, 0.25, 0xf8fafc, 8.8);
          shake = 0.42;
          pulseFlash(0.38, 100);
        }
        const t = (elapsed - 7.05) / 0.7;
        warrior.root.position.set(lerp(0.85, -0.55, easeInOutQuad(t)), Math.sin(t * Math.PI) * 2.1, 0);
        setPose(warrior, blendPose(POSES.hook, POSES.flyingKick, easeOutCubic(Math.min(1, t * 2.4))));
        targetCamPos.set(-0.5 + t * 1.9, 2.4, 7.6);
        targetLook.set(warrior.root.position.x + 0.35, warrior.root.position.y + 1.5, 0);
      } else if (elapsed < 8.55) {
        // 7.75–8.55s: 360° Spinning Kick!
        if (!flags.spin && elapsed >= 7.9) {
          flags.spin = true;
          triggerBurst(0.2, 2.0, 0.2, 0xff2b55, 8.2);
          shake = 0.36;
        }
        const t = (elapsed - 7.75) / 0.8;
        warrior.root.position.set(lerp(-0.55, 0.05, t), Math.sin(t * Math.PI) * 1.05, 0);
        warrior.root.rotation.y = t * Math.PI * 2;
        setPose(warrior, POSES.spinKick);
        targetCamPos.set(0.35, 2.1, 7.2);
        targetLook.set(0, 1.65, 0);
      } else if (elapsed < 9.2) {
        // 8.55–9.20s: BRIEF SLOW-MOTION MUSICAL FREEZE + Katana Draw charge!
        warrior.katanaGroup.visible = true;
        warrior.root.rotation.y = 0;
        const t = (elapsed - 8.55) / 0.65;
        setPose(warrior, blendPose(POSES.spinKick, POSES.katanaWindup, easeOutCubic(t)));
        warrior.root.position.set(-0.35, 0, 0);
        auraSprite.position.set(-0.2, 2.0, 0.3);
        auraMat.opacity = 0.35 + t * 0.55;
        auraSprite.scale.set(2.8 + t * 1.8, 2.8 + t * 1.8, 1);
        targetCamPos.set(1.45, 2.25, lerp(6.6, 5.4, t));
        targetLook.set(0.05, 1.75, 0);
      } else if (elapsed < 9.75) {
        // 9.20–9.75s: STRONGEST ATTACK — EXPLOSIVE KATANA SLASH!
        warrior.katanaGroup.visible = true;
        if (!flags.slash) {
          flags.slash = true;
          slashLife = 1.25;
          slashMesh.position.set(0.65, 1.9, 0.55);
          slashMesh.rotation.set(0.28, -0.18, -0.92);
          slashOuter.material.color.setHex(0xff2050);
          slashOuter.position.copy(slashMesh.position);
          slashOuter.rotation.copy(slashMesh.rotation);
          shockLife = 1.15;
          shockMat.color.setHex(0xff2050);
          triggerBurst(1.2, 1.9, 0.5, 0xff2050, 11.5);
          shake = 0.85;
          pulseFlash(0.88, 180);
        }
        const st = easeOutCubic(clamp01((elapsed - 9.2) / 0.34));
        setPose(warrior, blendPose(POSES.katanaWindup, POSES.katanaSlash, st));
        warrior.root.position.set(lerp(-0.35, 0.65, st), 0, 0);
        targetCamPos.set(lerp(1.45, -0.5, st), 1.95, lerp(5.4, 8.6, st));
        targetLook.set(0.2, 1.65, 0);
      } else if (elapsed < 10.35) {
        // 9.75–10.35s: Heroic Landing Stance + metallic assembly tension
        if (!flags.heroic) { flags.heroic = true; setPhase(2); }
        const t = (elapsed - 9.75) / 0.6;
        warrior.katanaGroup.visible = true;
        warrior.root.position.set(lerp(0.65, 0, easeOutCubic(t)), 0, 0);
        warrior.root.rotation.y = lerp(0, -0.25, easeOutCubic(t));
        setPose(warrior, blendPose(POSES.katanaSlash, POSES.heroicStance, easeOutCubic(t)));
        targetCamPos.set(Math.sin(t * 1.1) * 1.6, 1.85, 7.0);
        targetLook.set(0, 1.65, 0);
      } else {
        // 10.35–15.65s: Logo Reveal (10.35s) & SURYA CORE Climax (13.05s)
        if (!flags.logo && elapsed >= 10.35) {
          flags.logo = true;
          setPhase(3);
          shockLife = 1.05;
          shockMat.color.setHex(0x00e5ff);
          triggerBurst(0, 2.0, 0.4, 0x00e5ff, 10.5);
          shake = 0.55;
          pulseFlash(0.55, 140);
        }
        if (!flags.surya && elapsed >= 13.05) {
          flags.surya = true;
          setPhase(4);
          shockLife = 1.25;
          shockMat.color.setHex(0xfacc15);
          triggerBurst(0, 2.2, 0.6, 0xfacc15, 12.5);
          shake = 0.72;
          pulseFlash(0.68, 170);
        }
        if (!flags.fade && elapsed >= INTRO_FADE_START_S) {
          flags.fade = true;
          setPhase(5);
        }
        if (elapsed >= INTRO_VISUAL_END_S) {
          handleFinish(false);
          return;
        }
        warrior.katanaGroup.visible = true;
        warrior.root.position.set(0, 0, -2.8);
        warrior.root.rotation.y = -0.25 + Math.sin(elapsed * 0.55) * 0.14;
        setPose(warrior, POSES.heroicStance);
        targetCamPos.set(Math.sin(elapsed * 0.4) * 1.35, 2.55, 11.0);
        targetLook.set(0, 1.75, 0);
      }

      // Smooth camera interpolation + impact shake
      camera.position.lerp(targetCamPos, Math.min(1, rawDt * 7.5));
      if (shake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake * 0.8;
        shake = Math.max(0, shake - rawDt * 1.9);
      }
      camera.lookAt(targetLook);

      if (shockLife > 0) {
        shockLife = Math.max(0, shockLife - rawDt * 1.55);
        shockRing.scale.setScalar(0.6 + (1 - shockLife) * 7.2);
        shockMat.opacity = shockLife * 0.85;
      }

      if (slashLife > 0) {
        slashLife = Math.max(0, slashLife - rawDt * 2.0);
        const s = 0.85 + (1 - Math.min(1, slashLife)) * 0.78;
        slashMesh.scale.setScalar(s);
        slashOuter.scale.setScalar(s * 1.04);
        slashMat.opacity = Math.min(1, slashLife * 1.35);
        slashOuter.material.opacity = Math.min(0.85, slashLife * 1.1);
      }

      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - rawDt * 1.35);
        const arr = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i++) {
          arr[i * 3] += burstVel[i].x * rawDt;
          arr[i * 3 + 1] += burstVel[i].y * rawDt;
          arr[i * 3 + 2] += burstVel[i].z * rawDt;
          burstVel[i].y -= 9.5 * rawDt;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstMat.opacity = burstLife;
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', onResize);
      flashTimers.forEach(clearTimeout);
      if (raf !== null) cancelAnimationFrame(raf);
      smokeTex.dispose();
      auraTex.dispose();
      ambGeo.dispose();
      ambMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      slashGeo.dispose();
      slashMat.dispose();
      coneGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, replayKey, handleFinish]);

  return (
    <div
      className={`sc-intro ${phase === 5 ? 'fade-out' : ''}`}
      role="dialog"
      aria-label="TYPING WARRIOR cinematic introduction"
    >
      <div ref={mountRef} className="sc-intro-3d" aria-hidden="true" />
      <div className={`sc-intro-vignette ${phase >= 3 ? 'deep' : ''}`} aria-hidden="true" />
      <div className="sc-intro-flash" style={{ opacity: flash }} aria-hidden="true" />

      {/* Autoplay unlock prompt (only shown if browser blocks initial audio gesture) */}
      {audioBlocked && (
        <button
          type="button"
          className="sc-enable-audio-btn"
          onClick={handleEnableSound}
        >
          <Volume2 size={16} /> Tap to Enable Cinematic Soundtrack
        </button>
      )}

      {/* PHASE 3: Original TYPING WARRIOR Game Logo Metallic 3D Reveal */}
      <div className={`tw-logo-reveal ${phase === 3 ? 'active' : phase > 3 ? 'exit' : ''}`}>
        <div className="tw-logo-sheen-wrap">
          <img
            src="./typing-warrior-logo.png"
            alt="TYPING WARRIOR Logo"
            className="tw-intro-emblem"
          />
        </div>
        <h1 className="tw-intro-title">TYPING WARRIOR</h1>
        <p className="tw-intro-tag">TYPE FAST. FIGHT HARD. CONQUER ALL.</p>
      </div>

      {/* PHASE 4: Exact Presenter Credit — PRESENTED BY / SURYA CORE */}
      <div className={`sc-presenter-reveal ${phase >= 4 ? 'active' : ''}`}>
        <div className="sc-presenter-kicker">PRESENTED BY</div>
        <div className="sc-presenter-name" data-text="SURYA CORE">
          SURYA CORE
        </div>
        <div className="sc-presenter-line" aria-hidden="true" />
      </div>

      {/* Compact bottom-left audio controls HUD */}
      <div className="sc-audio-hud" role="group" aria-label="Intro audio controls">
        <button
          type="button"
          className="sc-hud-icon-btn"
          onClick={() => updateAudioSetting({ musicMuted: !muted })}
          aria-label={muted ? 'Unmute intro audio' : 'Mute intro audio'}
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <label className="sc-hud-slider" title="Intro music volume">
          <span>MUS</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={introMusicVol}
            aria-label="Intro music volume"
            onChange={(e) => updateAudioSetting({ introMusicVolume: Number(e.target.value), musicMuted: false })}
          />
        </label>
        <label className="sc-hud-slider" title="Sound effects volume">
          <span>SFX</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={sfxVol}
            aria-label="Sound effects volume"
            onChange={(e) => updateAudioSetting({ sfxVolume: Number(e.target.value), musicMuted: false })}
          />
        </label>
        <button
          type="button"
          className="sc-hud-icon-btn"
          onClick={handleReplay}
          aria-label="Replay intro with music"
          title="Replay Intro with Music"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      <button
        type="button"
        className="sc-skip-btn"
        onClick={() => handleFinish(true)}
      >
        Skip Intro
      </button>
    </div>
  );
}
