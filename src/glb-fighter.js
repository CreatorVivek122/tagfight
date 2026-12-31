/* Chhāyā Yuddh 3D — Full-Color PBR Rigged GLB Fighter + Mixamo AnimationMixer + Weapon Sockets + Victory Dances */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadAnimationLibrary, buildHeroClips } from './anim-library.js';

const UNIT_SCALE = 0.0115;

// Heroes that currently have rigged Mixamo-compatible PBR GLBs (nakul uses procedural Fighter3D fallback until generated!)
export const RIGGED_HERO_IDS = new Set([
  'arjun', 'bali', 'bheem', 'duryodhan', 'karna', 'sahadev', 'wukong',
]);

// Separate PBR weapon GLBs & exact grip transforms inside mixamorigRightHand / LeftHand
// In Mixamo sword_idle: RightHand +X points UP & FORWARD (blade/head axis), +Y points down fingers.
// Weapons are upright (+Y = heavy head/tip, -Y = handle/base).
// handleY slides the handle UP inside the rotated weapon pivot so the palm closes cleanly around the handle!
const WEAPON_GLB_CONFIG = {
  arjun: {
    file: 'assets/models/weapon_gandiva_clean.glb',
    bone: 'mixamorigLeftHand',
    scale: 0.68,
    handleY: 0.0,
    // In Gandiva GLB, curved bow wood sits on -X and string sits on +X.
    // Using Euler XYZ [0, PI, +PI/2] flips bow wood onto LeftHand +Y (pointing FORWARD toward opponent in bow draw/idle!)
    // and keeps bow top pointing UP along LeftHand -X while string faces BACK toward Arjun's drawing hand!
    gripRot: [0, Math.PI, Math.PI * 0.5],
    handPos: [0, 0.075, 0.015],
  },
  bheem: {
    file: 'assets/models/weapon_gada_vayu_textured.glb',
    bone: 'mixamorigRightHand',
    scale: 0.64,
    handleY: 0.68,
    gripRot: [0, 0, -Math.PI * 0.5], // RightHand +X points UP & FORWARD
    handPos: [0, 0.085, 0.01],
  },
  duryodhan: {
    file: 'assets/models/weapon_gada_iron_textured.glb',
    bone: 'mixamorigRightHand',
    scale: 0.66,
    handleY: 0.68,
    gripRot: [0, 0, -Math.PI * 0.5],
    handPos: [0, 0.085, 0.01],
  },
  karna: {
    file: 'assets/models/weapon_vasavi_spear_textured.glb',
    bone: 'mixamorigRightHand',
    scale: 1.05,
    handleY: 0.16,
    gripRot: [0, 0, -Math.PI * 0.5],
    handPos: [0, 0.085, 0.01],
  },
};

// Signature Victory Dance Emote mapping (requested by user!)
const VICTORY_DANCE_MAP = {
  wukong: 'dance_bboy',
  bali: 'dance_swing',
  bheem: 'dance_robot',
  duryodhan: 'dance_bboy',
  arjun: 'victory',
  karna: 'victory',
  sahadev: 'victory',
};
const ALL_DANCES = ['dance_bboy', 'dance_robot', 'dance_swing'];

const _loader = new GLTFLoader();
const _glbCache = new Map();
let _animLibPromise = null;

export function preloadAnimLibrary() {
  if (!_animLibPromise) _animLibPromise = loadAnimationLibrary('assets/models');
  return _animLibPromise;
}

function loadGlbTemplate(url) {
  if (!_glbCache.has(url)) {
    _glbCache.set(url, _loader.loadAsync(url));
  }
  return _glbCache.get(url);
}

function makeProceduralFallbackWeapon(type, def, metalBump) {
  const g = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: new THREE.Color(def.trim), metalness: 0.85, roughness: 0.28, bumpMap: metalBump, bumpScale: 0.02 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc2ccd9, metalness: 0.90, roughness: 0.22, bumpMap: metalBump, bumpScale: 0.015 });
  const staffMat = new THREE.MeshStandardMaterial({ color: 0x7c1c1c, metalness: 0.18, roughness: 0.55 });
  const glowMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(def.glow), emissive: new THREE.Color(def.accent), emissiveIntensity: 1.4 });

  if (type === 'khanda') {
    const pivot = new THREE.Group();
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.20, 8), trim);
    pivot.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.13), trim);
    guard.position.y = 0.09;
    pivot.add(guard);
    const ks = new THREE.Shape();
    ks.moveTo(-0.030, 0); ks.lineTo(0.030, 0); ks.lineTo(0.048, 0.78);
    ks.lineTo(0.0, 0.94); ks.lineTo(-0.048, 0.78); ks.closePath();
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(ks, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }),
      steel
    );
    blade.rotation.y = Math.PI * 0.5;
    blade.position.set(-0.006, 0.10, 0);
    pivot.add(blade);
    pivot.rotation.set(0, 0, -Math.PI * 0.5); // align blade along RightHand +X (up & forward!)
    g.add(pivot);
  } else if (type === 'staff') {
    const pivot = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 1.88, 12), staffMat);
    core.position.y = 0.14;
    pivot.add(core);
    [-0.78, 1.06].forEach((ey) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.17, 12), trim);
      cap.position.y = ey;
      pivot.add(cap);
    });
    pivot.rotation.set(0, 0, -Math.PI * 0.5); // align staff along RightHand +X (palm grip!)
    g.add(pivot);
  } else if (type === 'vajraFists') {
    const fist = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), trim);
    fist.scale.set(0.95, 1.0, 0.95);
    g.add(fist);
    [-0.026, 0.026].forEach((ox) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.085, 5), glowMat);
      sp.position.set(ox, 0.082, 0);
      g.add(sp);
    });
  }
  return g;
}

/* Build a sleek glowing 3D divine arrow for Arjun's U (Gandiva) & I/Space (Pashupata Astra) summons! */
function makeSummonedArrow3D() {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c, emissive: 0x38d8ff, emissiveIntensity: 1.45, metalness: 0.72, roughness: 0.22,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x5ae8ff, emissiveIntensity: 2.6, metalness: 0.35, roughness: 0.15,
  });
  const fletchMat = new THREE.MeshStandardMaterial({
    color: 0xffd270, emissive: 0xffa629, emissiveIntensity: 1.4, side: THREE.DoubleSide,
  });
  // Arrow runs along +Y (arrowhead at +0.62, nock/fletching at -0.52) so grip lines right onto opponent!
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 1.04, 8), shaftMat);
  shaft.position.y = 0.04;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.24, 4), tipMat);
  tip.scale.set(0.65, 1, 1.25);
  tip.position.y = 0.62;
  g.add(tip);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.20), fletchMat);
    f.position.y = -0.38;
    f.rotation.y = (i * Math.PI * 2) / 3;
    g.add(f);
  }
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.012, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x5ce8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  auraRing.rotation.x = Math.PI * 0.5;
  auraRing.position.y = 0.42;
  g.add(auraRing);
  g.userData = { shaftMat, tipMat, auraRing };
  g.visible = false;
  return g;
}

export class GLBFighter3D {
  constructor(def, slot, sharedTex) {
    this.def = def;
    this.slot = slot;
    this.sharedTex = sharedTex;
    this.root = new THREE.Group();
    this.modelPivot = new THREE.Group();
    this.root.add(this.modelPivot);

    // Maintain Fighter3D-compatible field so three-main.js works seamlessly
    this.bones = { model: this.modelPivot };
    this.ready = false;
    this.isShadowVisual = false;
    this.flashTimer = 0;
    this.mixer = null;
    this.actions = {};
    this.currentClipId = null;
    this.currentFacingYaw = slot === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    this.modelPivot.rotation.y = this.currentFacingYaw;
    this.bodyMeshes = [];
    this.origMats = new Map();
    this.shadowMat = null;
    this.halo = null;
    this.chakram = null;
    this.summonedArrow = null;
    this.arrowRing = null;
    this.arrowTipRef = null;
    this.leftHandRef = null;
    this.rightHandRef = null;
    this.footBones = null;
    this.soleOffsets = null;
    this._tmpFoot = new THREE.Vector3();
    this.victoryDanceIdx = ALL_DANCES.indexOf(VICTORY_DANCE_MAP[def.id] || 'dance_bboy');
    if (this.victoryDanceIdx < 0) this.victoryDanceIdx = 0;
    this.victoryOverrideDance = null;
    this.victoryElapsed = 0;

    // Grounded contact shadow disc right beneath fighter
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.85),
      new THREE.MeshBasicMaterial({
        map: sharedTex.contactShadow, transparent: true, opacity: 0.58, depthWrite: false,
      })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.018;
    this.root.add(contact);
    this.contactShadow = contact;

    // Block / parry energy shield ring
    const shield = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.accent), transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false,
      })
    );
    shield.position.set(0.55, 1.18, 0);
    shield.rotation.y = Math.PI * 0.5;
    shield.visible = false;
    this.modelPivot.add(shield);
    this.shield = shield;

    this._initAsync();
  }

  async _initAsync() {
    try {
      const wepCfg = WEAPON_GLB_CONFIG[this.def.id];
      const [lib, heroGltf, wepGltf] = await Promise.all([
        preloadAnimLibrary(),
        loadGlbTemplate(`assets/models/${this.def.id}_rigged.glb`),
        wepCfg ? loadGlbTemplate(wepCfg.file) : Promise.resolve(null),
      ]);

      const clone = SkeletonUtils.clone(heroGltf.scene);
      clone.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          // Ensure PBR color texture uses sRGB + smooth slightly toned roughness so arena lights sparkle without plastic wash
          if (n.material) {
            const m = n.material.clone();
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
            m.metalness = Math.min(m.metalness ?? 0.25, 0.45);
            m.roughness = Math.max(m.roughness ?? 0.55, 0.42);
            m.needsUpdate = true;
            n.material = m;
            this.bodyMeshes.push(n);
            this.origMats.set(n, m);
          }
        }
      });

      // Authentic Shadow Fight 4 obsidian silhouette: deep charcoal-black body with cool cyan rim reflection (NOT baby-blue wash!)
      this.shadowMat = new THREE.MeshStandardMaterial({
        color: 0x05080f,
        metalness: 0.72,
        roughness: 0.34,
        emissive: new THREE.Color(0x032038),
        emissiveIntensity: 0.18,
      });
      // Soft electric-cyan Shadow Form rim light (only visible when in Shadow Form!)
      const sLight = new THREE.PointLight(0x28d6ff, 0, 4.2, 1.8);
      sLight.position.set(0, 1.35, -0.85);
      this.modelPivot.add(sLight);
      this.shadowLight = sLight;
      // Subtle attack windup / strike telegraph light so players clearly read incoming blows!
      const aLight = new THREE.PointLight(new THREE.Color(this.def.glow || '#ffd270'), 0, 4.5, 1.8);
      aLight.position.set(0.35, 1.35, 0.55);
      this.modelPivot.add(aLight);
      this.attackLight = aLight;

      this.modelPivot.add(clone);

      // Attach weapon (separate PBR GLB where ready, else richly sculpted procedural PBR weapon!)
      if (wepCfg && wepGltf) {
        const hand = clone.getObjectByName(wepCfg.bone);
        if (hand) {
          const wClone = wepGltf.scene.clone(true);
          wClone.traverse((n) => {
            if (n.isMesh) {
              n.castShadow = true;
              n.receiveShadow = true;
              if (n.material && n.material.map) n.material.map.colorSpace = THREE.SRGBColorSpace;
              if (n.material) this.bodyMeshes.push(n);
              if (n.material) this.origMats.set(n, n.material);
            }
          });
          const grip = new THREE.Group();
          const pivot = new THREE.Group();
          pivot.rotation.set(wepCfg.gripRot[0], wepCfg.gripRot[1], wepCfg.gripRot[2]);
          wClone.scale.setScalar(wepCfg.scale);
          // Slide weapon along its OWN handle axis INSIDE pivot BEFORE hand rotation!
          wClone.position.set(0, wepCfg.handleY * wepCfg.scale, 0);
          pivot.add(wClone);
          grip.position.set(wepCfg.handPos[0], wepCfg.handPos[1], wepCfg.handPos[2]);
          grip.add(pivot);
          hand.add(grip);
        }
      } else {
        const rHand = clone.getObjectByName('mixamorigRightHand');
        if (rHand) {
          const procW = makeProceduralFallbackWeapon(this.def.weaponType, this.def, this.sharedTex.metalBump);
          procW.position.set(0, this.def.weaponType === 'vajraFists' ? 0.052 : 0.085, 0.01);
          rHand.add(procW);
        }
        if (this.def.weaponType === 'vajraFists') {
          const lHand = clone.getObjectByName('mixamorigLeftHand');
          if (lHand) {
            const procL = makeProceduralFallbackWeapon('vajraFists', this.def, this.sharedTex.metalBump);
            procL.position.set(0, 0.052, 0.01);
            lHand.add(procL);
          }
        }
      }

      // Arjun's summonable divine 3D arrow (materializes dynamically between both hands on U & I/Space!)
      if (this.def.id === 'arjun') {
        const lH = clone.getObjectByName('mixamorigLeftHand');
        const rH = clone.getObjectByName('mixamorigRightHand');
        this.leftHandRef = lH || null;
        this.rightHandRef = rH || null;
        const arr = makeSummonedArrow3D();
        // Attach to modelPivot so arrow always points straight from drawing hand -> bow hand -> rival!
        this.modelPivot.add(arr);
        this.summonedArrow = arr;
        this.arrowRing = arr.userData.auraRing;
        this.arrowTipRef = arr.userData.tipMat;
      }

      // Iconic mythological signature VFX attachments (kept cleanly BEHIND the warrior so they never clip the face!)
      const spine2 = clone.getObjectByName('mixamorigSpine2');
      const spine1 = clone.getObjectByName('mixamorigSpine1');
      if (this.def.id === 'karna' && spine2) {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.39, 0.018, 10, 44),
          new THREE.MeshStandardMaterial({
            color: 0xffd270, emissive: 0xffa629, emissiveIntensity: 1.85, roughness: 0.2, metalness: 0.8,
          })
        );
        halo.position.set(0, 0.28, -0.34);
        spine2.add(halo);
        this.halo = halo;
      }
      if (this.def.id === 'sahadev' && spine1) {
        // Golden holstered Chakram disc behind hip/lower back (clean silhouette, zero floating O-ring by face!)
        const chakram = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.016, 8, 28),
          new THREE.MeshStandardMaterial({
            color: 0xffdf8e, emissive: 0x8b5cf6, emissiveIntensity: 0.85, metalness: 0.90, roughness: 0.22,
          })
        );
        chakram.position.set(-0.16, 0.04, -0.26);
        spine1.add(chakram);
        this.chakram = chakram;
      }

      // Capture exact rest sole-to-bone vertical offsets in local model space (independent of spawn height!)
      clone.updateMatrixWorld(true);
      const lf = clone.getObjectByName('mixamorigLeftFoot');
      const rf = clone.getObjectByName('mixamorigRightFoot');
      const lt = clone.getObjectByName('mixamorigLeftToeBase');
      const rt = clone.getObjectByName('mixamorigRightToeBase');
      if (lf && rf && lt && rt) {
        const wp = new THREE.Vector3();
        const baseWorldY = this.modelPivot.getWorldPosition(wp).y;
        const getY = (b) => { b.getWorldPosition(wp); return wp.y - baseWorldY; };
        this.footBones = [lf, rf, lt, rt];
        this.soleOffsets = [getY(lf), getY(rf), getY(lt), getY(rt)];
      }

      // Build scaled AnimationMixer clips
      const hips = clone.getObjectByName('mixamorigHips');
      const heroHipY = hips ? hips.position.y : 0.92;
      const clips = buildHeroClips(lib, heroHipY);
      this.mixer = new THREE.AnimationMixer(clone);
      for (const [id, clip] of Object.entries(clips)) {
        const act = this.mixer.clipAction(clip);
        act.setLoop(clip.userData.loop ? THREE.LoopRepeat : THREE.LoopOnce, clip.userData.loop ? Infinity : 1);
        act.clampWhenFinished = !clip.userData.loop;
        this.actions[id] = act;
      }

      // Start immediately in signature combat idle!
      const idleId = this._idleClipId();
      this._playClip(idleId, 0.0, 1.0, true);
      this.ready = true;
    } catch (err) {
      console.error(`[GLBFighter3D] Failed to load ${this.def.id}:`, err);
    }
  }

  _idleClipId() {
    // Use proud heroic sword_idle for ALL armed heroes (avoids Fight Idle's hunched boxer elbow crossing the weapon!)
    if (this.def.weaponType === 'vajraFists') return 'fight_idle_2';
    return 'sword_idle';
  }

  _playClip(id, fadeSec = 0.12, timeScale = 1.0, force = false, startAt = 0.0) {
    if (!this.mixer) return;
    const next = this.actions[id] || this.actions[this._idleClipId()] || this.actions.fight_idle;
    if (!next) return;
    const actualId = this.actions[id] ? id : this._idleClipId();
    if (!force && this.currentClipId === actualId) {
      next.timeScale = timeScale;
      return;
    }
    const prev = this.currentClipId ? this.actions[this.currentClipId] : null;
    next.reset();
    if (startAt > 0) next.time = startAt;
    next.timeScale = timeScale;
    next.enabled = true;
    next.play();
    if (prev && prev !== next && fadeSec > 0) {
      prev.crossFadeTo(next, fadeSec, false);
    }
    this.currentClipId = actualId;
  }

  cycleVictoryDance() {
    this.victoryDanceIdx = (this.victoryDanceIdx + 1) % ALL_DANCES.length;
    this.victoryOverrideDance = ALL_DANCES[this.victoryDanceIdx];
    this._playClip(this.victoryOverrideDance, 0.25, 1.0, true);
  }

  _pickAttackClip(f) {
    const wt = this.def.weaponType;
    const key = (f.move && f.move.key) || 'light1';
    if (f.move && f.move.isRanged) {
      return wt === 'bow' ? 'bow_shot' : 'magic_1h';
    }
    if (key === 'sweep') return 'kick_low';
    if (key === 'launcher') return wt === 'gada' || wt === 'ironGada' ? 'uppercut_big' : 'uppercut';
    if (key === 'air' || key === 'kick') return wt === 'staff' ? 'kick_roll' : 'kick_high';
    if (wt === 'vajraFists') {
      return ({ light1: 'punch_1', light2: 'boxing', light3: 'headbutt', heavy: 'uppercut_big', lunge: 'boxing', finisher: 'uppercut_big' })[key] || 'punch_1';
    }
    if (wt === 'gada' || wt === 'ironGada') {
      return ({ light1: 'sword_slash_1', light2: 'sword_slash_3', light3: 'sword_atk_2', heavy: 'great_slash', lunge: 'sword_atk_3', finisher: 'great_slash' })[key] || 'great_slash';
    }
    if (wt === 'khanda' || wt === 'talwar') {
      return ({ light1: 'sword_atk_1', light2: 'sword_atk_2', light3: 'sword_atk_3', heavy: 'sword_slash_2', lunge: 'sword_atk_4', finisher: 'sword_slash_1' })[key] || 'sword_atk_1';
    }
    // spear / staff / bow melee
    return ({ light1: 'sword_atk_1', light2: 'sword_atk_4', light3: 'sword_atk_2', heavy: 'great_slash', lunge: 'sword_atk_3', finisher: 'sword_slash_1' })[key] || 'sword_atk_1';
  }

  _updateMaterials(f, dt) {
    if (!this.ready) return;
    const isShadow = f.shadowFormTimer > 0 || f.state === 'shadow_cast';
    if (f.hitFlash > 0) this.flashTimer = Math.max(this.flashTimer, 0.085);

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      this.wasFlashing = true;
      for (const m of this.bodyMeshes) {
        if (!m.material.emissive) continue;
        m.material.emissive.setHex(0xfff2c2);
        m.material.emissiveIntensity = 0.58;
      }
      return;
    }

    if (this.wasFlashing) {
      this.wasFlashing = false;
      for (const m of this.bodyMeshes) {
        const orig = this.origMats.get(m);
        if (orig && orig.emissive) {
          orig.emissive.setHex(0x000000);
          orig.emissiveIntensity = 0;
        }
      }
    }

    if (isShadow && !this.isShadowVisual) {
      for (const m of this.bodyMeshes) m.material = this.shadowMat;
      if (this.shadowLight) this.shadowLight.intensity = 6.5;
      this.isShadowVisual = true;
    } else if (!isShadow && this.isShadowVisual) {
      for (const m of this.bodyMeshes) m.material = this.origMats.get(m);
      if (this.shadowLight) this.shadowLight.intensity = 0;
      this.isShadowVisual = false;
    }
  }

  sync(f, time, dt) {
    this._updateMaterials(f, dt);

    const worldX = f.x * UNIT_SCALE;
    const worldY = -f.y * UNIT_SCALE;
    this.root.position.set(worldX, worldY, f.slot === 0 ? 0.08 : -0.08);

    // Smooth yaw turn when players switch sides (+X = +PI/2, -X = -PI/2)
    const targetYaw = f.facing >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    this.currentFacingYaw = THREE.MathUtils.lerp(this.currentFacingYaw, targetYaw, 1 - Math.exp(-16 * dt));
    this.modelPivot.rotation.y = this.currentFacingYaw;

    // Grounded contact shadow stays flush on floor
    this.contactShadow.position.y = -worldY + 0.018;
    const airScale = THREE.MathUtils.clamp(1 - worldY * 0.18, 0.45, 1.0);
    this.contactShadow.scale.set(airScale, airScale, 1);
    this.contactShadow.material.opacity = 0.56 * airScale;

    if (!this.ready || !this.mixer) return;

    // Select & blend animation clip from engine state
    if (this.flashTimer > 0) {
      this.modelPivot.position.x = -f.facing * 0.08 * Math.min(1, this.flashTimer / 0.085);
    } else {
      this.modelPivot.position.x = THREE.MathUtils.lerp(this.modelPivot.position.x, 0, 1 - Math.exp(-18 * dt));
    }

    const st = f.state;
    if (st === 'victory') {
      this.victoryElapsed += dt;
      const sig = this.victoryOverrideDance || VICTORY_DANCE_MAP[this.def.id] || 'victory';
      // Heroes with heroic victory pose break into a celebratory dance after 1.8s!
      const clipId = (sig === 'victory' && this.victoryElapsed > 1.8)
        ? ALL_DANCES[this.victoryDanceIdx]
        : sig;
      this._playClip(clipId, 0.22, 1.0);
    } else {
      this.victoryElapsed = 0;
      this.victoryOverrideDance = null;
      if (st === 'attack') {
        const atkId = this._pickAttackClip(f);
        if (this.def.id === 'arjun' && f.move && f.move.isRanged) {
          // Immediately snap into archery draw & aim pose (no 1.6s dead windup!)
          this._playClip('bow_draw', 0.05, 1.55, false, 0.35);
        } else {
          const speed = (atkId === 'bow_shot') ? 2.4 : (f.move && f.move.key === 'heavy' ? 1.45 : 1.75);
          this._playClip(atkId, 0.07, speed);
        }
      } else if (st === 'shadow_cast') {
        if (this.def.id === 'arjun') {
          // Full heroic Pashupata archery draw right at peak aim!
          this._playClip('bow_shot', 0.07, 1.25, false, 2.25);
        } else {
          this._playClip('magic_area', 0.10, 1.5);
        }
      } else if (st === 'walk_f') {
        this._playClip(this.def.weaponType === 'khanda' ? 'sword_walk' : 'walk_f', 0.12, 1.25);
      } else if (st === 'walk_b') {
        this._playClip('walk_b', 0.12, 1.25);
      } else if (st === 'crouch') {
        this._playClip('crouch', 0.10, 1.0);
      } else if (st === 'block') {
        this._playClip(f.crouching ? 'crouch_block' : (this.def.weaponType === 'khanda' ? 'sword_block' : 'block'), 0.08, 1.0);
      } else if (st === 'blockstun') {
        this._playClip(this.def.weaponType === 'khanda' ? 'sword_block_hit' : 'block_react', 0.05, 1.4);
      } else if (st === 'jump') {
        this._playClip('jump', 0.08, 1.25);
      } else if (st === 'dash_f') {
        this._playClip('dodge_f', 0.06, 1.7);
      } else if (st === 'dash_b') {
        this._playClip('dodge_b', 0.06, 1.7);
      } else if (st === 'roll') {
        this._playClip('roll', 0.06, 1.9);
      } else if (st === 'hitstun') {
        this._playClip('hit_heavy', 0.05, 1.45);
      } else if (st === 'launched') {
        this._playClip('hit_uppercut', 0.06, 1.3);
      } else if (st === 'knockdown') {
        this._playClip('knockdown', 0.08, 1.35);
      } else if (st === 'wakeup') {
        this._playClip('wakeup', 0.10, 1.7);
      } else if (st === 'throw') {
        this._playClip('throw_agg', 0.08, 1.9);
      } else if (st === 'defeat') {
        this._playClip(f.grounded ? 'defeat_idle' : 'defeat', 0.12, 1.0);
      } else {
        this._playClip(this._idleClipId(), 0.16, 1.0);
      }
    }

    this.mixer.update(dt);

    // Real-time exact foot-to-carpet ground locking (prevents sunken ankles/toes on EVERY animation!)
    if (this.footBones && this.soleOffsets) {
      const airborne = f.y < -1 || st === 'jump' || st === 'launched' || st === 'knockdown';
      if (!airborne) {
        this.modelPivot.position.y = 0;
        this.modelPivot.updateMatrixWorld(true);
        let minSoleY = Infinity;
        for (let i = 0; i < 4; i++) {
          this.footBones[i].getWorldPosition(this._tmpFoot);
          const soleY = this._tmpFoot.y - this.soleOffsets[i];
          if (soleY < minSoleY) minSoleY = soleY;
        }
        // Shift modelPivot vertically so the lowest boot sole rests flush at floor plane (root Y + 0.004)
        this.modelPivot.position.y = (worldY + 0.004) - minSoleY;
      } else {
        this.modelPivot.position.y = THREE.MathUtils.lerp(this.modelPivot.position.y, 0, 1 - Math.exp(-14 * dt));
      }
    }

    if (this.attackLight) {
      const attacking = f.state === 'attack' && f.move;
      if (attacking) {
        const isHeavy = f.move.key === 'heavy' || f.move.key === 'lunge' || f.move.key === 'finisher';
        this.attackLight.intensity = f.moveTime < f.move.startup ? (isHeavy ? 10 : 5) : 14;
      } else {
        this.attackLight.intensity = 0;
      }
    }

    // Animate Arjun's summoned divine glowing 3D arrow between drawing hand -> bow hand -> opponent!
    if (this.summonedArrow) {
      const showU = st === 'attack' && f.move && f.move.isRanged;
      const showAstra = st === 'shadow_cast';
      this.summonedArrow.visible = !!(showU || showAstra);
      if (this.summonedArrow.visible) {
        const isAstraArrow = showAstra;
        const sc = isAstraArrow ? 1.45 : 1.02;
        this.summonedArrow.scale.setScalar(sc);
        // Position arrow cleanly at chest/aim height pointing straight forward (+Z local -> facing rival!)
        if (this.rightHandRef) {
          this.modelPivot.updateMatrixWorld(true);
          const wpR = new THREE.Vector3();
          this.rightHandRef.getWorldPosition(wpR);
          this.modelPivot.worldToLocal(wpR);
          this.summonedArrow.position.set(wpR.x * 0.35, Math.max(1.18, wpR.y), wpR.z + (isAstraArrow ? 0.68 : 0.48));
        } else {
          this.summonedArrow.position.set(0, 1.32, isAstraArrow ? 0.72 : 0.56);
        }
        // Align arrow +Y straight forward along modelPivot +Z (aimed directly at opponent!)
        this.summonedArrow.rotation.set(Math.PI * 0.5, 0, 0);
        if (this.arrowRing) {
          this.arrowRing.rotation.z = time * 12;
          const pScale = 1 + Math.sin(time * 24) * 0.18;
          this.arrowRing.scale.setScalar(isAstraArrow ? 1.85 * pScale : pScale);
        }
        if (this.arrowTipRef) {
          this.arrowTipRef.emissive.setHex(isAstraArrow ? 0x28e4ff : 0xffe07a);
          this.arrowTipRef.emissiveIntensity = isAstraArrow ? 3.4 : 2.3;
        }
      }
    }

    // Animate signature attachments (keep Karna's solar halo clearly behind his head/back, never crossing his face!)
    if (this.halo) {
      this.halo.rotation.set(0, f.facing >= 0 ? -0.58 : 0.58, time * 0.9);
    }
    if (this.chakram) {
      this.chakram.rotation.set(0, 0.35, time * 4.5);
    }

    // Block / parry energy shield ring
    const blocking = st === 'block' || st === 'blockstun';
    this.shield.visible = blocking;
    if (blocking) {
      this.shield.material.color.setHex(
        f.parryTimer > 0 ? 0xffe88a : (this.isShadowVisual ? 0x48d8ff : parseInt(this.def.accent.slice(1), 16))
      );
      this.shield.material.opacity = f.parryTimer > 0 ? 0.56 : 0.28;
    }
  }
}
