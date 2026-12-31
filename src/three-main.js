/* Chhāyā Yuddh 3D — Three.js r188 WebGL + Bloom + IBL + Dynamic 2.5D Fighting Camera */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  createMetalBump, createStarFlareTexture, createSoftGlowTexture,
  createSlashArcTexture, createShockRingTexture, createPillarTexture, createContactShadowTexture
} from './three-textures.js';
import { buildArena3D, updateArena3D } from './three-arenas.js';
import { Fighter3D } from './three-fighter.js';
import { GLBFighter3D, RIGGED_HERO_IDS, preloadAnimLibrary } from './glb-fighter.js';
import { VFXSystem3D } from './three-vfx.js';

const CY = window.CY;
const C = CY.CFG;
const UNIT_SCALE = 0.0115;

function initThreeGame() {
  CY.loadSettings();

  // Headless decoupled combat engine (handles all mechanics, inputs, AI, hitstop & audio!)
  const engine = new CY.GameEngine(null);
  // Start title screen showcasing iconic Karna (glowing solar halo!) vs Bheem on Swarga Sabha (trailer throne hall!)
  engine.arena = CY.ARENA_MAP.swarga;
  engine.p1.def = CY.FIGHTER_MAP.bheem;
  engine.p1.maxHp = engine.p1.def.hp;
  engine.p1.reset(-220, 1);
  engine.p2.def = CY.FIGHTER_MAP.karna;
  engine.p2.maxHp = engine.p2.def.hp;
  engine.p2.reset(220, -1);

  const ui = new CY.GameUI(engine);
  ui.p1Id = 'bheem';
  ui.p2Id = 'karna';
  ui.arenaId = 'swarga';
  ui._refreshArenaChips();
  ui._refreshPreviews();

  CY.engine = engine;
  CY.ui = ui;

  // 1. WebGLRenderer (r188, PCFShadowMap, ACESFilmicToneMapping)
  const mount = document.getElementById('game-mount');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  // 2. Scene + PMREM RoomEnvironment IBL (authentic metallic gold/steel reflections!)
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;
  pmrem.dispose();

  // 3. Elevated Cinematic 2.5D Fighting Camera (matching trailer FOV ~38°!)
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.2, 80);
  camera.position.set(0, 2.35, 9.2);
  camera.lookAt(0, 1.35, 0);

  // 4. EffectComposer + Selective Crisp UnrealBloomPass + OutputPass
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.22, // subtle selective bloom — ZERO armor washout!
    0.34, // radius
    1.38  // high threshold so only halos, eyes, flares, cyan veins & sky-pillars glow!
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // 5. Shared procedural PBR & VFX textures
  const sharedTex = {
    metalBump: createMetalBump(),
    flare: createStarFlareTexture(),
    glow: createSoftGlowTexture(),
    slash: createSlashArcTexture(),
    ring: createShockRingTexture(),
    pillar: createPillarTexture(),
    contactShadow: createContactShadowTexture()
  };

  // 6. Build initial 3D Arena & 3D Rigged PBR Fighters (procedural Fighter3D fallback for any hero without a GLB yet, e.g. Nakul)
  preloadAnimLibrary().catch((err) => console.warn('Anim library preload warning:', err));
  const createFighter3D = (def, slot) => (
    RIGGED_HERO_IDS.has(def.id)
      ? new GLBFighter3D(def, slot, sharedTex)
      : new Fighter3D(def, slot, sharedTex)
  );

  let currentArenaId = engine.arena.id;
  let arenaObj = buildArena3D(scene, currentArenaId, sharedTex);

  let f3d = [
    createFighter3D(engine.p1.def, 0),
    createFighter3D(engine.p2.def, 1)
  ];
  scene.add(f3d[0].root, f3d[1].root);

  const vfx = new VFXSystem3D(scene, sharedTex);

  // 7. Projected floating callout layer
  const calloutLayer = document.getElementById('callout-layer');
  const activeCallouts = [];
  const tmpVec = new THREE.Vector3();

  function spawnCallout(x2d, y2d, text, color) {
    if (!calloutLayer) return;
    const el = document.createElement('div');
    el.className = 'world-callout';
    el.textContent = text;
    el.style.color = color || '#ffe88a';
    calloutLayer.appendChild(el);
    activeCallouts.push({ el, x: x2d * UNIT_SCALE, y: -y2d * UNIT_SCALE, life: 0.9, maxLife: 0.9 });
  }

  // Subscribe to headless combat VFX events
  CY.events.on('match_started', () => {
    vfx.clear();
    activeCallouts.forEach((c) => c.el.remove());
    activeCallouts.length = 0;
  });
  CY.events.on('vfx_hit', (ev) => {
    vfx.spawnImpactFlare(ev.x, ev.y, ev.color || '#ffd98a', ev.crit ? 3.2 : 2.1);
    vfx.spawnSparks(ev.x, ev.y, ev.color || '#ffd98a', ev.crit ? 26 : 14);
  });
  CY.events.on('vfx_parry', (ev) => {
    vfx.spawnImpactFlare(ev.x, ev.y, '#fff0ad', 3.6);
    vfx.spawnRing(ev.x, ev.y, '#ffe88a', 155);
    vfx.spawnSparks(ev.x, ev.y, '#ffe88a', 28);
  });
  CY.events.on('vfx_ring', (ev) => vfx.spawnRing(ev.x, ev.y, ev.color, ev.radius));
  CY.events.on('vfx_callout', (ev) => spawnCallout(ev.x, ev.y, ev.text, ev.color));
  CY.events.on('vfx_astra', (ev) => vfx.spawnAstra3D(ev));

  // Optional 3D hitbox wireframe helpers for Training Dojo
  const boxHelpers = [0, 1].map(() => {
    const m = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.45)),
      new THREE.LineBasicMaterial({ color: 0x3ef2ff })
    );
    m.visible = false;
    scene.add(m);
    return m;
  });

  // Expose read-only test & lighting probe globals
  window.renderer = renderer;
  window.scene = scene;
  window.CY_DEBUG = () => ({
    renderer: 'THREE_WEBGL_3D',
    three: THREE.REVISION,
    screen: ui.screen,
    mode: engine.mode,
    phase: engine.phase,
    paused: engine.paused,
    round: engine.round,
    clock: Math.ceil(engine.roundClock),
    arena: engine.arena.id,
    p1: { id: engine.p1.def.id, hp: Math.ceil(engine.p1.hp), shadow: Math.round(engine.p1.shadow), x: Math.round(engine.p1.x), y: Math.round(engine.p1.y), state: engine.p1.state, rounds: engine.p1.roundsWon },
    p2: { id: engine.p2.def.id, hp: Math.ceil(engine.p2.hp), shadow: Math.round(engine.p2.shadow), x: Math.round(engine.p2.x), y: Math.round(engine.p2.y), state: engine.p2.state, rounds: engine.p2.roundsWon },
    projectiles: engine.projectiles.length,
    effects: engine.effects.length,
    drawCalls: renderer.info.render.calls,
    p1Rigged: !!f3d[0].ready,
    p2Rigged: !!f3d[1].ready,
    p1Clip: f3d[0].currentClipId || null,
    p2Clip: f3d[1].currentClipId || null
  });

  // Wire Victory Dance button on the open cinematic Result frame
  const danceBtn = document.getElementById('btn-result-dance');
  if (danceBtn) {
    danceBtn.addEventListener('click', () => {
      [engine.p1, engine.p2].forEach((f, idx) => {
        if (f.state === 'victory' && typeof f3d[idx].cycleVictoryDance === 'function') {
          f3d[idx].cycleVictoryDance();
        }
      });
    });
  }

  // Keyboard routing
  const preventScroll = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyV' && !e.repeat && (engine.phase === 'match_end' || engine.phase === 'round_end')) {
      [engine.p1, engine.p2].forEach((f, idx) => {
        if (f.state === 'victory' && typeof f3d[idx].cycleVictoryDance === 'function') {
          f3d[idx].cycleVictoryDance();
        }
      });
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      const anySub = document.getElementById('dialog-settings').open || document.getElementById('dialog-controls').open;
      if (!anySub && ui.screen === 'fight') {
        e.preventDefault();
        engine.togglePause();
      }
      return;
    }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (document.querySelector('dialog[open]')) return;
    if (ui.screen === 'fight' && preventScroll.has(e.code)) e.preventDefault();
    if (!e.repeat) engine.handleKey(e.code, true);
  });
  window.addEventListener('keyup', (e) => engine.handleKey(e.code, false));

  // Responsive resize
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    ui._updateTouchVisibility();
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('blur', () => { engine.held.p1.clear(); engine.held.p2.clear(); engine.touchHeld.clear(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { engine.held.p1.clear(); engine.held.p2.clear(); CY.audio.suspend(true); }
    else CY.audio.suspend(false);
  });

  // Rebuild fighter 3D rig whenever fighter selection changes
  function syncFighterModels() {
    [engine.p1, engine.p2].forEach((f, idx) => {
      const wantId = ui.screen === 'select' ? (idx === 0 ? ui.p1Id : ui.p2Id) : f.def.id;
      if (f3d[idx].def.id !== wantId) {
        scene.remove(f3d[idx].root);
        f3d[idx] = createFighter3D(CY.FIGHTER_MAP[wantId], idx);
        scene.add(f3d[idx].root);
      }
    });
    const wantArena = ui.screen === 'select' ? ui.arenaId : engine.arena.id;
    if (currentArenaId !== wantArena) {
      scene.remove(arenaObj.group);
      currentArenaId = wantArena;
      arenaObj = buildArena3D(scene, currentArenaId, sharedTex);
    }
  }

  // Main render loop using THREE.Timer (r188+)
  const timer = new THREE.Timer();
  timer.connect(document);
  let fixedAcc = 0;
  const lastSwing = [null, null];
  const camTargetPos = new THREE.Vector3(0, 2.7, 11.4);
  const camLookAt = new THREE.Vector3(0, 1.4, 0);

  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(Math.max(timer.getDelta(), 0), 0.05);

    syncFighterModels();

    if (ui.screen !== 'select') {
      fixedAcc += dt;
      let steps = 0;
      while (fixedAcc >= C.FIXED_DT && steps < 4) {
        engine.step(C.FIXED_DT);
        fixedAcc -= C.FIXED_DT;
        steps++;
      }
      f3d[0].sync(engine.p1, engine.time, dt);
      f3d[1].sync(engine.p2, engine.time, dt);

      // Spawn unmistakable feathered 3D weapon slash ribbon + impact pop synced cleanly from attacker shoulder toward rival!
      [engine.p1, engine.p2].forEach((f, idx) => {
        if (f.state === 'attack' && f.move && !f.move.isRanged && f.moveTime >= f.move.startup * 0.72 && lastSwing[idx] !== f.move) {
          lastSwing[idx] = f.move;
          const isHeavy = f.move.key === 'heavy' || f.move.key === 'lunge' || f.move.key === 'finisher';
          const arcOrigin = new THREE.Vector3(f.x * UNIT_SCALE + f.facing * 0.85, Math.max(0.82, -f.y * UNIT_SCALE + 1.30), 0.42);
          const tilt = f.move.key === 'sweep' ? 0.95 : f.move.key === 'launcher' ? -0.95 : 0.16;
          vfx.spawnSlashArc(arcOrigin, f.facing, f.move.spark || f.def.glow, isHeavy ? 1.52 : 1.24, tilt);
        } else if (f.state !== 'attack') {
          lastSwing[idx] = null;
        }
      });

      // Training Dojo 3D hurtboxes
      [engine.p1, engine.p2].forEach((f, idx) => {
        const show = engine.showHitboxes && engine.mode === 'training' && ui.screen === 'fight';
        boxHelpers[idx].visible = show;
        if (show) {
          const isDown = f.state === 'knockdown';
          boxHelpers[idx].position.set(f.x * UNIT_SCALE, isDown ? 0.35 : 1.15, 0);
          boxHelpers[idx].scale.set(isDown ? 1.8 : 0.78, isDown ? 0.45 : (f.crouching ? 1.35 : 2.15), 1);
        }
      });
    } else {
      // Showcase both full 3D fighters heroically facing each other cleanly above the roster strip!
      engine.time += dt;
      const d1 = { def: CY.FIGHTER_MAP[ui.p1Id], slot: 0, x: -205, y: 0, vx: 0, vy: 0, facing: 1, state: 'idle', shadowFormTimer: 0, hitFlash: 0, rig: { pose: CY.BASE_POSE } };
      const d2 = { def: CY.FIGHTER_MAP[ui.p2Id], slot: 1, x: 205, y: 0, vx: 0, vy: 0, facing: -1, state: 'idle', shadowFormTimer: 0, hitFlash: 0, rig: { pose: CY.BASE_POSE } };
      f3d[0].sync(d1, engine.time, dt);
      f3d[1].sync(d2, engine.time, dt);
      f3d[0].bones.model.rotation.y = Math.PI / 2 - 0.35;
      f3d[1].bones.model.rotation.y = -Math.PI / 2 + 0.35;
      boxHelpers[0].visible = false;
      boxHelpers[1].visible = false;
    }

    // Dynamic cinematic 3D camera (with heroic KO / Victory Dance orbit angle!)
    const isEndScene = ui.screen === 'result' || (ui.screen === 'fight' && (engine.phase === 'round_end' || engine.phase === 'match_end'));
    const winner = engine.p1.state === 'victory' ? engine.p1 : engine.p2.state === 'victory' ? engine.p2 : engine.p1;
    const isAstra = engine.p1.state === 'shadow_cast' || engine.p2.state === 'shadow_cast';
    const someoneAttacking = engine.p1.state === 'attack' || engine.p2.state === 'attack';
    const midX = ui.screen === 'select' ? 0 : ((engine.p1.x + engine.p2.x) * 0.5 * UNIT_SCALE);
    const sep = ui.screen === 'select' ? 4.2 : Math.abs(engine.p1.x - engine.p2.x) * UNIT_SCALE;
    const shakeS = engine.cam.trauma * engine.cam.trauma * (CY.settings.shake || 0);
    const sx = shakeS * Math.sin(engine.time * 42) * 0.30;
    const sy = shakeS * Math.cos(engine.time * 37) * 0.20;

    if (isEndScene) {
      // Dramatic low-angle 3/4 Victory Orbit framing the dancing winner cleanly between top/bottom banners!
      const wx = winner.x * UNIT_SCALE * 0.65 + midX * 0.35;
      const orbitX = CY.settings.reduceMotion ? 0 : Math.sin(engine.time * 0.65) * 1.45;
      camTargetPos.set(THREE.MathUtils.clamp(wx + orbitX, -4.5, 4.5), 1.62, 6.2);
      camLookAt.set(THREE.MathUtils.clamp(wx, -3.5, 3.5), 1.05, 0);
    } else {
      const targetZ = CY.settings.reduceMotion
        ? 9.2
        : (ui.screen === 'select'
          ? 10.6
          : THREE.MathUtils.clamp(5.8 + sep * 0.60, 6.3, 10.0) - (isAstra ? 1.15 : someoneAttacking ? 0.38 : 0));
      const titleShiftX = (ui.screen === 'title' && window.innerWidth > 760) ? -1.75 : 0;
      const heroY = (ui.screen === 'select' ? 2.1 : (isAstra ? 1.72 : (someoneAttacking ? 1.88 : 2.08)));
      camTargetPos.set(THREE.MathUtils.clamp(midX, -3.5, 3.5) + titleShiftX + sx, heroY + sy, targetZ);
      camLookAt.set(THREE.MathUtils.clamp(midX, -3.5, 3.5) + titleShiftX, ui.screen === 'select' ? 0.22 : 1.18, 0);
    }
    const camLerp = 1 - Math.exp(-(isEndScene ? 3.2 : 8.5) * dt);
    camera.position.lerp(camTargetPos, camLerp);
    camera.lookAt(camLookAt);

    // Update 3D Arena + VFX + Projectiles
    updateArena3D(arenaObj.dynamic, engine.time, dt, ui.screen === 'select' ? 0 : engine.eclipse);
    vfx.syncProjectiles(engine.projectiles);
    vfx.update(dt);

    // Project 3D floating combat callouts to screen space
    for (let i = activeCallouts.length - 1; i >= 0; i--) {
      const c = activeCallouts[i];
      c.life -= dt;
      if (c.life <= 0) { c.el.remove(); activeCallouts.splice(i, 1); continue; }
      c.y += dt * 0.65;
      tmpVec.set(c.x, c.y, 0.3).project(camera);
      const px = (tmpVec.x * 0.5 + 0.5) * window.innerWidth;
      const py = (-tmpVec.y * 0.5 + 0.5) * window.innerHeight;
      c.el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${0.85 + (1 - c.life / c.maxLife) * 0.3})`;
      c.el.style.opacity = String(Math.min(1, (c.life / c.maxLife) * 1.4));
    }

    composer.render();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThreeGame);
} else {
  initThreeGame();
}

