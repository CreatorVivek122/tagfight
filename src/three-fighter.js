/* Chhāyā Yuddh 3D — Heroic Sculpted 3D PBR Mythological Warriors (Lathe/Extrude Anatomy + Obsidian Shadow Form) */
import * as THREE from 'three';

const UNIT_SCALE = 0.0115;

function makeMat(color, metalness, roughness, bumpMap, emissive = 0x000000, emissiveIntensity = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    metalness,
    roughness,
    bumpMap: bumpMap || null,
    bumpScale: bumpMap ? 0.022 : 0,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    ...extra
  });
}

function enableShadow(obj) {
  obj.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = !n.userData.noShadow;
      n.receiveShadow = !n.userData.noShadow;
    }
  });
}

/* Sculpted curved cloth drape panel (replaces stiff bell skirt!) */
function makeDrapeGeo(topW, botW, len, curveZ) {
  const geo = new THREE.PlaneGeometry(1, len, 4, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +len/2 top -> -len/2 bottom
    const t = THREE.MathUtils.clamp(1 - (y + len * 0.5) / len, 0, 1); // 0 top, 1 bottom (clamped against -1e-16 NaN!)
    const w = THREE.MathUtils.lerp(topW, botW, Math.pow(t, 0.85));
    const zCurve = Math.sin(t * Math.PI * 0.72) * curveZ + (1 - Math.abs(x) * 2) * 0.022;
    pos.setX(i, x * w);
    pos.setY(i, -t * len);
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

/* Heroic V-taper anatomical torso profile (deep overlap at waist so extreme leans never gap!) */
function makeTorsoGeo(bulk) {
  const pts = [
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.148 * bulk, -0.04),
    new THREE.Vector2(0.148 * bulk, 0.04),  // tight waist tucked inside belt
    new THREE.Vector2(0.168 * bulk, 0.16),  // obliques / lower ribs
    new THREE.Vector2(0.208 * bulk, 0.30),  // ribcage flare
    new THREE.Vector2(0.258 * bulk, 0.45),  // broad heroic chest/lats
    new THREE.Vector2(0.242 * bulk, 0.53),  // upper pecs / clavicles
    new THREE.Vector2(0.135 * bulk, 0.58),  // traps slope into neck
    new THREE.Vector2(0.01, 0.59)
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/* Sculpted muscular limb segment (bottom-to-top winding for outward normals!) */
function makeLimbGeo(rTop, rMid, rBot, len) {
  const pts = [
    new THREE.Vector2(0.005, -len),
    new THREE.Vector2(rBot, -len * 0.92),
    new THREE.Vector2(rMid, -len * 0.42),
    new THREE.Vector2(rTop, -len * 0.08),
    new THREE.Vector2(0.005, 0)
  ];
  return new THREE.LatheGeometry(pts, 12);
}

/* Ornate tiered Indian Kirita / Mukut crown profile */
function makeCrownGeo(baseR, height, tiers) {
  const pts = [new THREE.Vector2(baseR * 0.98, 0), new THREE.Vector2(baseR * 1.06, height * 0.12)];
  for (let i = 0; i < tiers; i++) {
    const t0 = 0.14 + (i / tiers) * 0.72;
    const t1 = 0.14 + ((i + 0.55) / tiers) * 0.72;
    const r0 = baseR * (1.0 - (i / tiers) * 0.58);
    pts.push(new THREE.Vector2(r0 * 1.04, height * t0));
    pts.push(new THREE.Vector2(r0 * 0.80, height * t1));
  }
  pts.push(new THREE.Vector2(baseR * 0.24, height * 0.88));
  pts.push(new THREE.Vector2(0.006, height));
  return new THREE.LatheGeometry(pts, 16);
}

/* Sculpted human cranium + tapered heroic jaw profile */
function makeHeadGeo() {
  const pts = [
    new THREE.Vector2(0.005, -0.145), // chin point
    new THREE.Vector2(0.068, -0.122), // jawline
    new THREE.Vector2(0.105, -0.055), // cheeks
    new THREE.Vector2(0.118, 0.015),  // temples/brow
    new THREE.Vector2(0.122, 0.082),  // upper cranium
    new THREE.Vector2(0.090, 0.142),
    new THREE.Vector2(0.005, 0.165)
  ];
  return new THREE.LatheGeometry(pts, 16);
}

export class Fighter3D {
  constructor(def, slot, sharedTex) {
    this.def = def;
    this.slot = slot;
    this.metalBump = sharedTex.metalBump;
    this.shadowBlobTex = sharedTex.contactShadow;
    this.root = new THREE.Group();
    this.isShadowVisual = false;
    this.flashTimer = 0;

    // Darker, richer cinematic PBR palette (no white blowout or toy-plastic gloss!)
    this.mats = {
      skin: makeMat(def.skin, 0.02, 0.70, null),
      armor: makeMat(def.armor, 0.72, 0.36, this.metalBump),
      armorDk: makeMat(def.armorDark, 0.66, 0.44, this.metalBump),
      trim: makeMat(def.trim, 0.82, 0.32, this.metalBump),
      primary: makeMat(def.primary, 0.06, 0.82, null),
      cloth: makeMat(def.cloth, 0.04, 0.90, null, 0x000000, 0, { side: THREE.DoubleSide }),
      boot: makeMat(def.boot || '#22150e', 0.16, 0.66, null),
      hair: makeMat(def.hair || '#120d0f', 0.06, 0.80, null),
      steel: makeMat('#adb8c8', 0.86, 0.28, this.metalBump),
      glow: new THREE.MeshStandardMaterial({
        color: new THREE.Color(def.glow),
        emissive: new THREE.Color(def.accent),
        emissiveIntensity: 1.55,
        roughness: 0.28,
        metalness: 0.2
      }),
      eye: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(def.glow),
        emissiveIntensity: 2.1
      }),
      // Energy vein strips: subtle darkened brass in normal form -> electric cyan cracks in Shadow Form!
      rune: makeMat(def.trim, 0.78, 0.38, null, def.accent, 0.12)
    };

    // Saved original material states for instant Shadow Form / hit-flash restoration
    this.origColors = new Map();
    Object.entries(this.mats).forEach(([k, m]) => {
      this.origColors.set(k, {
        color: m.color.clone(),
        emissive: m.emissive.clone(),
        emissiveIntensity: m.emissiveIntensity,
        metalness: m.metalness,
        roughness: m.roughness
      });
    });

    this.bones = {};
    this._buildRig(def);
    enableShadow(this.root);

    // Subtle grounded contact shadow disc right beneath fighter's stance!
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.85),
      new THREE.MeshBasicMaterial({
        map: this.shadowBlobTex, transparent: true, opacity: 0.58, depthWrite: false
      })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(0, 0.018, 0);
    contact.userData.noShadow = true;
    this.root.add(contact);
    this.bones.contactShadow = contact;
  }

  _buildRig(def) {
    const bScale = def.bodyBuild === 'titan' ? 1.13 : def.bodyBuild === 'muscular' ? 1.06 : def.bodyBuild === 'lithe' ? 0.98 : 1.02;
    const bulk = def.bodyBuild === 'titan' ? 1.18 : def.bodyBuild === 'muscular' ? 1.10 : def.bodyBuild === 'lithe' ? 0.90 : 1.0;

    const model = new THREE.Group();
    model.scale.setScalar(bScale);
    this.root.add(model);
    this.bones.model = model;

    // 1. Pelvis / Sleek Waist / Split Battle-Dhoti Drapes & Armored Thigh Tassets
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 1.08, 0);
    model.add(pelvis);
    this.bones.pelvis = pelvis;

    const hipGeo = new THREE.CylinderGeometry(0.148 * bulk, 0.168 * bulk, 0.19, 14);
    const hipMesh = new THREE.Mesh(hipGeo, this.mats.primary);
    hipMesh.scale.set(1.06, 1, 0.78);
    pelvis.add(hipMesh);

    // Snug carved leather & gold Kamarbandh belt (replaces hula-hoop torus!)
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.156 * bulk, 0.020, 8, 22), this.mats.trim);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.08, 0.80, 1);
    belt.position.y = 0.075;
    pelvis.add(belt);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), this.mats.rune);
    buckle.scale.set(1.15, 0.88, 0.52);
    buckle.position.set(0, 0.075, 0.142 * bulk);
    pelvis.add(buckle);

    // Split hanging silk front & back dhoti panels (ALL use this.mats.cloth — zero Shadow Form leak!)
    const frontFlapPivot = new THREE.Group();
    frontFlapPivot.position.set(0, 0.04, 0.125 * bulk);
    const frontFlap = new THREE.Mesh(makeDrapeGeo(0.19 * bulk, 0.25 * bulk, 0.52, 0.045), this.mats.cloth);
    frontFlapPivot.add(frontFlap);
    const fTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24 * bulk, 0.028, 0.012), this.mats.rune);
    fTrim.position.set(0, -0.49, 0.028);
    frontFlapPivot.add(fTrim);
    pelvis.add(frontFlapPivot);
    this.bones.flapFront = frontFlapPivot;

    const backFlapPivot = new THREE.Group();
    backFlapPivot.position.set(0, 0.04, -0.125 * bulk);
    const backFlap = new THREE.Mesh(makeDrapeGeo(0.21 * bulk, 0.29 * bulk, 0.56, -0.055), this.mats.cloth);
    backFlapPivot.add(backFlap);
    const bTrim = new THREE.Mesh(new THREE.BoxGeometry(0.28 * bulk, 0.028, 0.012), this.mats.rune);
    bTrim.position.set(0, -0.53, -0.032);
    backFlapPivot.add(bTrim);
    pelvis.add(backFlapPivot);
    this.bones.flapBack = backFlapPivot;

    // Angled armored side thigh-tassets (kusazuri-inspired Indian warrior plates!)
    this.bones.tassets = [];
    [-1, 1].forEach((side) => {
      const tPivot = new THREE.Group();
      tPivot.position.set(side * 0.17 * bulk, 0.03, 0);
      tPivot.rotation.z = side * 0.22;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.34, 0.19 * bulk), this.mats.armorDk);
      plate.position.y = -0.17;
      tPivot.add(plate);
      const border = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, 0.195 * bulk), this.mats.rune);
      border.position.y = -0.33;
      tPivot.add(border);
      pelvis.add(tPivot);
      this.bones.tassets.push(tPivot);
    });

    // 2. Sculpted Athletic V-Taper Spine / Torso / Gorget / Flowing Cape
    const spine = new THREE.Group();
    spine.position.set(0, 0.05, 0);
    pelvis.add(spine);
    this.bones.spine = spine;

    const torsoMat = def.bareChest ? this.mats.skin : this.mats.armor;
    const torso = new THREE.Mesh(makeTorsoGeo(bulk), torsoMat);
    torso.scale.set(1.06, 1.0, 0.72);
    spine.add(torso);

    // Sculpted layered neck gorget collar (blends shoulders cleanly into neck!)
    const gorget = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115 * bulk, 0.215 * bulk, 0.085, 16),
      def.bareChest ? this.mats.trim : this.mats.armorDk
    );
    gorget.scale.set(1.04, 1, 0.76);
    gorget.position.y = 0.56;
    spine.add(gorget);

    // Flush-fitted chest armor seams / sacred harness / Kavacha emblem
    if (def.bareChest) {
      // Snug curved gold/leather cross-baldrics hugging the chest surface
      [-1, 1].forEach((dir) => {
        const baldric = new THREE.Mesh(new THREE.TorusGeometry(0.188 * bulk, 0.015, 6, 20, Math.PI * 0.72), this.mats.trim);
        baldric.position.set(0, 0.34, 0.025);
        baldric.rotation.y = Math.PI * 0.14;
        baldric.rotation.z = dir * 0.62;
        baldric.scale.set(1.0, 1.25, 0.74);
        spine.add(baldric);
      });
      // Center medallion clinging tightly to bare chest
      const med = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), this.mats.rune);
      med.scale.set(1, 1, 0.42);
      med.position.set(0, 0.34, 0.175 * bulk);
      spine.add(med);
    } else {
      // Sculpted center keel + thin glowing cyan energy seams on chestplate!
      const keel = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.34, 0.028), this.mats.rune);
      keel.position.set(0, 0.31, 0.176 * bulk);
      spine.add(keel);
      [-1, 1].forEach((side) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11 * bulk, 0.018, 0.022), this.mats.rune);
        rib.position.set(side * 0.085 * bulk, 0.38, 0.172 * bulk);
        rib.rotation.z = side * -0.22;
        spine.add(rib);
      });
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.068 * bulk, 0.014, 8, 16), this.mats.trim);
      crest.position.set(0, 0.41, 0.182 * bulk);
      spine.add(crest);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), this.mats.glow);
      gem.scale.set(1, 1, 0.45);
      gem.position.set(0, 0.41, 0.194 * bulk);
      gem.userData.noShadow = true;
      spine.add(gem);
    }

    // Hinged 3-segment flowing silk royal cape (tapered elegant width, thin cloth edge)
    const capeBase = new THREE.Group();
    capeBase.position.set(0, 0.52, -0.17 * bulk);
    spine.add(capeBase);
    const capeSegs = [];
    let parent = capeBase;
    const segLen = def.cape === 'royal' ? 0.36 : 0.28;
    const segW = def.cape === 'royal' ? 0.40 : 0.22;
    for (let i = 0; i < 3; i++) {
      const pivot = new THREE.Group();
      if (i > 0) pivot.position.y = -segLen;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(segW * (1 + i * 0.16), segLen, 0.022), this.mats.cloth);
      panel.position.y = -segLen * 0.5;
      pivot.add(panel);
      if (i === 2) {
        const hem = new THREE.Mesh(new THREE.BoxGeometry(segW * (1 + i * 0.16) + 0.015, 0.032, 0.026), this.mats.rune);
        hem.position.y = -segLen + 0.016;
        pivot.add(hem);
      }
      parent.add(pivot);
      capeSegs.push(pivot);
      parent = pivot;
    }
    this.bones.capeSegs = capeSegs;

    // Arjun's back arrow quiver
    if (def.quiver) {
      const quiver = new THREE.Group();
      quiver.position.set(-0.08, 0.38, -0.195 * bulk);
      quiver.rotation.z = 0.42;
      quiver.add(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.52, 10), this.mats.boot));
      for (let i = -1; i <= 1; i++) {
        const arr = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.12, 6), this.mats.glow);
        arr.position.set(i * 0.022, 0.32, 0);
        arr.userData.noShadow = true;
        quiver.add(arr);
      }
      spine.add(quiver);
    }

    // 3. Neck, Sculpted Cranium/Jaw, Visor Shadow, Narrow Glowing Eyes & Ornate Mythic Crowns
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.082, 0.13, 12), this.mats.skin);
    neck.position.y = 0.62;
    spine.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 0.77, 0.015);
    spine.add(head);
    this.bones.head = head;

    const skull = new THREE.Mesh(makeHeadGeo(), this.mats.skin);
    skull.scale.set(0.95, 1.0, 1.04);
    head.add(skull);

    // Subtle sculpted brow ridge (never blocks the eyes from side angles!)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.014, 0.036), this.mats.hair);
    brow.position.set(0, 0.044, 0.108);
    head.add(brow);

    // Hair cap + swept warrior ponytail with gold tie ring
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), this.mats.hair);
    hair.scale.set(0.98, 1.04, 1.08);
    hair.position.set(0, 0.038, -0.014);
    head.add(hair);
    const pony = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.30, 8), this.mats.hair);
    pony.position.set(0, -0.04, -0.145);
    pony.rotation.x = -0.38;
    head.add(pony);
    const hairRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.010, 6, 12), this.mats.trim);
    hairRing.position.set(0, 0.04, -0.12);
    hairRing.rotation.x = Math.PI / 2 - 0.35;
    head.add(hairRing);

    if (def.beard) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.125, 10), this.mats.hair);
      beard.rotation.x = Math.PI;
      beard.scale.set(0.96, 1.0, 0.68);
      beard.position.set(0, -0.098, 0.058);
      head.add(beard);
    }

    // Razor-sharp glowing narrow mythic eyes visible from both front & side!
    [-0.042, 0.042].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.014, 0.028), this.mats.eye);
      eye.position.set(ex, 0.018, 0.122);
      eye.rotation.z = ex < 0 ? -0.20 : 0.20;
      eye.userData.noShadow = true;
      head.add(eye);
    });

    this._addCrown3D(head, def);

    // Karna's glowing rotating solar halo (trailer signature!)
    if (def.halo) {
      const halo = new THREE.Group();
      halo.position.set(0, 0.06, -0.21);
      const hr = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.020, 10, 32), this.mats.glow);
      hr.userData.noShadow = true;
      halo.add(hr);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const len = i % 2 === 0 ? 0.22 : 0.12;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, len, 5), this.mats.glow);
        sp.position.set(Math.cos(a) * (0.28 + len * 0.45), Math.sin(a) * (0.28 + len * 0.45), 0);
        sp.rotation.z = a - Math.PI / 2;
        sp.userData.noShadow = true;
        halo.add(sp);
      }
      head.add(halo);
      this.bones.halo = halo;
    }

    // Sahadev's hovering rotating astral Chakram
    if (def.headgear === 'sahadev') {
      const chk = new THREE.Group();
      chk.position.set(-0.34, 0.68, -0.22);
      const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.020, 10, 28), this.mats.glow);
      cRing.userData.noShadow = true;
      chk.add(cRing);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 4), this.mats.glow);
        tooth.position.set(Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0);
        tooth.rotation.z = a - Math.PI / 2;
        tooth.userData.noShadow = true;
        chk.add(tooth);
      }
      spine.add(chk);
      this.bones.chakram = chk;
    }

    // 4. Sculpted Muscular Arms & Layered Pauldrons
    this.bones.armR = this._buildArm(spine, 1, bulk, def);
    this.bones.armL = this._buildArm(spine, -1, bulk, def);

    // Mount Primary 3D Forged Weapon (+ Dual-wield Off-Hand!)
    const weapon = this._buildWeapon3D(def.weaponType);
    this.bones.armR.hand.add(weapon);
    this.bones.weapon = weapon;

    const tip = new THREE.Object3D();
    tip.position.set(0, def.weaponType === 'spear' || def.weaponType === 'staff' ? 1.55 : 0.98, 0);
    weapon.add(tip);
    this.bones.weaponTip = tip;

    if (def.dualWield) {
      const offW = this._buildWeapon3D(def.weaponType);
      this.bones.armL.hand.add(offW);
    }

    // 5. Sculpted Muscular Legs, Knee Plates, Greaves & Curved Warrior Boots
    this.bones.legR = this._buildLeg(pelvis, 1, bulk, def);
    this.bones.legL = this._buildLeg(pelvis, -1, bulk, def);

    // 6. Articulated Tail (Bali & Wukong)
    if (def.tail) {
      const tailSegs = [];
      let tp = pelvis;
      const tBase = new THREE.Group();
      tBase.position.set(0, -0.02, -0.15 * bulk);
      tp.add(tBase);
      tp = tBase;
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Group();
        if (i > 0) g.position.set(0, 0.04, -0.22);
        const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 - i * 0.004, 0.20, 6, 8), this.mats.hair);
        seg.rotation.x = Math.PI / 2;
        seg.position.set(0, 0, -0.10);
        g.add(seg);
        tp.add(g);
        tailSegs.push(g);
        tp = g;
      }
      this.bones.tailSegs = tailSegs;
    }

    // 7. Wukong's twin sweeping pheasant-feather plumes
    if (def.plumes) {
      this.bones.plumes = [];
      [-0.055, 0.055].forEach((px, idx) => {
        const pl = new THREE.Group();
        pl.position.set(px, 0.14, -0.03);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(px * 2.2, 0.42, -0.26),
          new THREE.Vector3(px * 3.0, 0.34, -0.78),
          new THREE.Vector3(px * 2.4, 0.08, -1.24)
        ]);
        const geo = new THREE.TubeGeometry(curve, 16, 0.016, 6, false);
        pl.add(new THREE.Mesh(geo, idx === 0 ? this.mats.cloth : this.mats.trim));
        head.add(pl);
        this.bones.plumes.push(pl);
      });
    }

    // 8. Shield dome (only shown during guard/parry)
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 18, 14, 0, Math.PI, 0, Math.PI),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.accent),
        transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      })
    );
    shield.position.set(0, 1.15, 0.55);
    shield.visible = false;
    shield.userData.noShadow = true;
    model.add(shield);
    this.bones.shield = shield;
  }

  _buildArm(spine, side, bulk, def) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.28 * bulk, 0.47, 0);
    spine.add(sh);

    // Sculpted layered curved pauldrons (2 overlapping plates hugging the shoulder!)
    const pTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.112 * bulk, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.50),
      this.mats.armor
    );
    pTop.scale.set(1.12, 0.78, 0.96);
    pTop.position.set(side * 0.025, 0.03, 0);
    pTop.rotation.z = -side * 0.52;
    sh.add(pTop);
    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.105 * bulk, 0.012, 6, 16, Math.PI * 1.4), this.mats.rune);
    pRim.rotation.x = Math.PI / 2;
    pRim.rotation.y = side * 0.48;
    pRim.position.set(side * 0.04, -0.015, 0);
    sh.add(pRim);

    const upper = new THREE.Mesh(makeLimbGeo(0.068 * bulk, 0.072 * bulk, 0.052 * bulk, 0.34), def.bareChest ? this.mats.skin : this.mats.primary);
    sh.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.33;
    sh.add(elbow);

    const forearm = new THREE.Mesh(makeLimbGeo(0.054 * bulk, 0.060 * bulk, 0.044 * bulk, 0.31), this.mats.armorDk);
    elbow.add(forearm);

    // Sculpted glowing cyan/brass bracer inlay band
    const bracer = new THREE.Mesh(new THREE.TorusGeometry(0.050 * bulk, 0.010, 6, 14), this.mats.rune);
    bracer.rotation.x = Math.PI / 2;
    bracer.position.y = -0.22;
    elbow.add(bracer);

    const hand = new THREE.Group();
    hand.position.y = -0.30;
    elbow.add(hand);
    hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), this.mats.skin));

    return { sh, elbow, hand };
  }

  _buildLeg(pelvis, side, bulk, def) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115 * bulk, -0.06, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(makeLimbGeo(0.096 * bulk, 0.092 * bulk, 0.064 * bulk, 0.47), this.mats.primary);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);

    // Angular sculpted armored knee-guard
    const kcap = new THREE.Mesh(new THREE.OctahedronGeometry(0.064 * bulk, 0), this.mats.armor);
    kcap.scale.set(0.85, 1.15, 0.65);
    kcap.position.set(0, 0, 0.048);
    knee.add(kcap);

    const shin = new THREE.Mesh(makeLimbGeo(0.064 * bulk, 0.072 * bulk, 0.046 * bulk, 0.46), this.mats.armorDk);
    knee.add(shin);

    // Greave front ridge stripe (lights up in Shadow Form!)
    const greaveStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.30, 0.018), this.mats.rune);
    greaveStripe.position.set(0, -0.22, 0.062 * bulk);
    knee.add(greaveStripe);

    // Sleek sculpted warrior boot (flat heel sole + tapered armored toe!)
    const bootBase = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.078, 0.215), this.mats.boot);
    bootBase.position.set(0, -0.47, 0.055);
    knee.add(bootBase);
    const bootToe = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.10, 6), this.mats.armor);
    bootToe.rotation.x = Math.PI / 2;
    bootToe.scale.set(0.88, 1.0, 0.68);
    bootToe.position.set(0, -0.475, 0.195);
    knee.add(bootToe);

    return { hip, knee };
  }

  _addCrown3D(head, def) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.132, 0.042, 16), this.mats.trim);
    band.position.y = 0.088;
    head.add(band);

    if (def.headgear === 'arjun') {
      const crown = new THREE.Mesh(makeCrownGeo(0.118, 0.30, 3), this.mats.armor);
      crown.position.y = 0.10;
      head.add(crown);
      // Curved swept peacock plume
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.quadraticCurveTo(0.05, 0.16, 0.0, 0.28);
      sh.quadraticCurveTo(-0.07, 0.18, -0.02, 0);
      const feather = new THREE.Mesh(
        new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }),
        makeMat('#159188', 0.25, 0.5, null, '#0a4a45', 0.3)
      );
      feather.rotation.y = Math.PI / 2;
      feather.rotation.z = -0.35;
      feather.position.set(0, 0.34, -0.06);
      head.add(feather);
    } else if (def.headgear === 'duryodhan') {
      const spire = new THREE.Mesh(makeCrownGeo(0.116, 0.32, 3), this.mats.armorDk);
      spire.position.y = 0.10;
      head.add(spire);
      [-1, 1].forEach((side) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.11, 0.14, 0.02),
          new THREE.Vector3(side * 0.18, 0.24, 0.0),
          new THREE.Vector3(side * 0.14, 0.35, -0.06)
        ]);
        head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.019, 6, false), this.mats.trim));
      });
    } else if (def.headgear === 'bheem' || def.headgear === 'karna' || def.headgear === 'bali') {
      const mukut = new THREE.Mesh(makeCrownGeo(0.118, 0.29, 3), def.headgear === 'karna' ? this.mats.trim : this.mats.armor);
      mukut.position.y = 0.10;
      head.add(mukut);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), this.mats.rune);
      finial.position.y = 0.41;
      head.add(finial);
    } else if (def.headgear === 'sahadev') {
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 8, 22, Math.PI), this.mats.rune);
      crest.position.set(0, 0.16, 0.04);
      head.add(crest);
    } else if (def.headgear === 'nakul') {
      // Sleek swept feathered steel wings (replaces flat rectangular boxes!)
      const ws = new THREE.Shape();
      ws.moveTo(0, 0);
      ws.quadraticCurveTo(0.06, 0.12, 0.26, 0.15);
      ws.quadraticCurveTo(0.16, 0.06, 0.22, 0.02);
      ws.quadraticCurveTo(0.10, -0.01, 0, -0.04);
      const wGeo = new THREE.ExtrudeGeometry(ws, { depth: 0.014, bevelEnabled: false });
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(wGeo, this.mats.steel);
        wing.position.set(side * 0.125, 0.11, -0.02);
        wing.rotation.y = side > 0 ? Math.PI / 2 - 0.18 : Math.PI / 2 + 0.18;
        wing.rotation.z = 0.25;
        head.add(wing);
      });
    } else if (def.headgear === 'wukong') {
      const jingu = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.016, 8, 22), this.mats.trim);
      jingu.rotation.x = Math.PI / 2;
      jingu.position.y = 0.098;
      head.add(jingu);
    }
  }

  _buildWeapon3D(type) {
    const g = new THREE.Group();
    if (type === 'gada' || type === 'ironGada') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 1.04, 10), this.mats.armorDk);
      shaft.position.y = 0.36;
      g.add(shaft);
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), this.mats.trim);
      pommel.position.y = -0.17;
      g.add(pommel);
      // Fluted lotus Gada mace head!
      const mPts = [
        new THREE.Vector2(0.032, 0.72),
        new THREE.Vector2(0.11, 0.78),
        new THREE.Vector2(0.195, 0.94),
        new THREE.Vector2(0.175, 1.08),
        new THREE.Vector2(0.085, 1.18),
        new THREE.Vector2(0.022, 1.24)
      ];
      const headMat = type === 'ironGada' ? this.mats.armorDk : this.mats.armor;
      g.add(new THREE.Mesh(new THREE.LatheGeometry(mPts, 10), headMat));
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ridge = new THREE.Mesh(
          type === 'ironGada' ? new THREE.ConeGeometry(0.028, 0.16, 5) : new THREE.BoxGeometry(0.022, 0.28, 0.055),
          this.mats.trim
        );
        ridge.position.set(Math.cos(a) * (type === 'ironGada' ? 0.22 : 0.175), 0.96, Math.sin(a) * (type === 'ironGada' ? 0.22 : 0.175));
        if (type === 'ironGada') {
          ridge.rotation.z = -Math.cos(a) * (Math.PI / 2);
          ridge.rotation.x = Math.sin(a) * (Math.PI / 2);
        } else {
          ridge.rotation.y = -a + Math.PI / 2;
        }
        g.add(ridge);
      }
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.18, 6), this.mats.rune);
      spike.position.y = 1.32;
      g.add(spike);
    } else if (type === 'bow') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.72, -0.22),
        new THREE.Vector3(0, -0.44, 0.22),
        new THREE.Vector3(0, -0.14, 0.12),
        new THREE.Vector3(0, 0, 0.08),
        new THREE.Vector3(0, 0.14, 0.12),
        new THREE.Vector3(0, 0.44, 0.22),
        new THREE.Vector3(0, 0.72, -0.22)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.024, 8, false), this.mats.trim));
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.42, 6), this.mats.glow);
      str.position.set(0, 0, -0.22);
      str.userData.noShadow = true;
      g.add(str);
      // Glowing nocked arrow pointing forward!
      const arr = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.88, 6), this.mats.glow);
      arr.rotation.x = Math.PI / 2;
      arr.position.set(0, 0, 0.22);
      arr.userData.noShadow = true;
      g.add(arr);
      g.rotation.x = -Math.PI / 2;
    } else if (type === 'spear') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.08, 10), this.mats.armorDk);
      shaft.position.y = 0.68;
      g.add(shaft);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.028, 0.12, 8), this.mats.trim);
      collar.position.y = 1.66;
      g.add(collar);
      // Diamond solar blade!
      const bs = new THREE.Shape();
      bs.moveTo(0, 0); bs.lineTo(0.068, 0.12); bs.lineTo(0, 0.50); bs.lineTo(-0.068, 0.12); bs.closePath();
      const blade = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bs, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }),
        this.mats.glow
      );
      blade.position.set(0, 1.70, -0.007);
      blade.userData.noShadow = true;
      g.add(blade);
    } else if (type === 'talwar') {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.19, 8), this.mats.trim);
      g.add(hilt);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.16), this.mats.trim);
      guard.position.y = 0.095;
      g.add(guard);
      // True curved beveled Talwar saber blade!
      const ts = new THREE.Shape();
      ts.moveTo(-0.022, 0);
      ts.quadraticCurveTo(-0.020, 0.45, 0.095, 0.90);
      ts.lineTo(0.055, 0.92);
      ts.quadraticCurveTo(-0.060, 0.45, -0.058, 0);
      ts.closePath();
      const blade = new THREE.Mesh(
        new THREE.ExtrudeGeometry(ts, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }),
        this.mats.steel
      );
      blade.rotation.y = Math.PI / 2;
      blade.position.set(-0.006, 0.10, 0.03);
      g.add(blade);
    } else if (type === 'khanda') {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.22, 8), this.mats.trim));
      const ks = new THREE.Shape();
      ks.moveTo(-0.035, 0); ks.lineTo(0.035, 0); ks.lineTo(0.056, 0.88);
      ks.lineTo(0.0, 1.06); ks.lineTo(-0.056, 0.88); ks.closePath();
      const blade = new THREE.Mesh(
        new THREE.ExtrudeGeometry(ks, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 }),
        this.mats.steel
      );
      blade.rotation.y = Math.PI / 2;
      blade.position.set(-0.007, 0.11, 0);
      g.add(blade);
    } else if (type === 'staff') {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.28, 12), this.mats.cloth);
      core.position.y = 0.62;
      g.add(core);
      [-0.50, 1.72].forEach((ey) => {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.20, 12), this.mats.trim);
        cap.position.y = ey;
        g.add(cap);
      });
    } else if (type === 'vajraFists') {
      const fist = new THREE.Mesh(new THREE.OctahedronGeometry(0.092, 0), this.mats.trim);
      fist.scale.set(0.95, 1.15, 0.95);
      g.add(fist);
      [-0.04, 0.04].forEach((ox) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.14, 5), this.mats.rune);
        sp.position.set(ox, 0.14, 0);
        g.add(sp);
      });
    }
    return g;
  }

  getWeaponTipWorld(outVec) {
    return this.bones.weaponTip.getWorldPosition(outVec);
  }

  /* True Shadow Fight 4 Shadow Form: matte dark charcoal-obsidian silhouette + razor-sharp electric cyan veins/eyes/trim! */
  _updateMaterials(f, dt) {
    const isShadow = f.shadowFormTimer > 0 || f.state === 'shadow_cast';
    if (f.hitFlash > 0) this.flashTimer = Math.max(this.flashTimer, 0.09);
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      Object.values(this.mats).forEach((m) => {
        m.emissive.setHex(0xffe9c2);
        m.emissiveIntensity = 0.52;
      });
      return;
    }

    if (isShadow) {
      Object.entries(this.mats).forEach(([k, m]) => {
        if (k === 'eye' || k === 'glow' || k === 'rune') {
          m.color.setHex(0xe0faff);
          m.emissive.setHex(0x28d6ff);
          m.emissiveIntensity = k === 'eye' ? 3.2 : 2.7;
        } else if (k === 'trim') {
          m.color.setHex(0x0c3456);
          m.emissive.setHex(0x22b8ff);
          m.emissiveIntensity = 1.15;
          m.metalness = 0.55;
          m.roughness = 0.38;
        } else {
          // Deep matte obsidian silhouette — NO flat baby-blue body wash!
          m.color.setHex(0x050911);
          m.emissive.setHex(0x041428);
          m.emissiveIntensity = 0.11;
          m.metalness = 0.35;
          m.roughness = 0.68;
        }
      });
      this.isShadowVisual = true;
    } else if (this.isShadowVisual || this.mats.skin.emissiveIntensity > 0) {
      Object.entries(this.mats).forEach(([k, m]) => {
        const o = this.origColors.get(k);
        m.color.copy(o.color);
        m.emissive.copy(o.emissive);
        m.emissiveIntensity = o.emissiveIntensity;
        m.metalness = o.metalness;
        m.roughness = o.roughness;
      });
      this.isShadowVisual = false;
    }
  }

  /* Sync 3D skeletal rig directly from headless GameEngine combat state & pose! */
  sync(f, time, dt) {
    this._updateMaterials(f, dt);

    const worldX = f.x * UNIT_SCALE;
    const worldY = -f.y * UNIT_SCALE;
    this.root.position.set(worldX, worldY, f.slot === 0 ? 0.08 : -0.08);
    this.bones.model.rotation.y = f.facing >= 0 ? Math.PI / 2 : -Math.PI / 2;

    // Grounded contact shadow follows fighter on floor height y = 0.018
    const cs = this.bones.contactShadow;
    cs.position.y = -worldY + 0.018;
    const airScale = THREE.MathUtils.clamp(1 - worldY * 0.18, 0.45, 1.0);
    cs.scale.set(airScale, airScale, 1);
    cs.material.opacity = 0.56 * airScale;

    const p = f.rig.pose;
    const pel = this.bones.pelvis;
    const sp = this.bones.spine;

    const bob = f.state === 'idle' ? Math.sin(time * 3.4 + f.slot) * 0.022 : 0;
    const py = 1.08 + (p.hipY + 86) * 0.011 + bob;
    if (f.state === 'knockdown' || (f.state === 'defeat' && f.grounded)) {
      pel.position.set(0, 0.22, 0);
      pel.rotation.set(-1.46, 0, 0);
    } else if (f.state === 'launched') {
      pel.position.set(0, Math.max(0.55, py), 0);
      pel.rotation.set(-0.9 - f.stateTime * 2.8, 0, 0);
    } else {
      pel.position.set(0, Math.max(0.45, py), 0);
      pel.rotation.set(0, 0, 0);
    }

    sp.rotation.x = p.torsoLean * 0.90;
    let twist = 0;
    if (f.state === 'attack' && f.move) {
      twist = f.moveTime < f.move.startup ? -0.46 : 0.58;
      if (f.move.key === 'light2') twist *= -1;
    } else if (f.state === 'idle') {
      twist = 0.26;
    }
    sp.rotation.y = THREE.MathUtils.lerp(sp.rotation.y, twist, 1 - Math.exp(-16 * dt));

    this.bones.head.rotation.x = p.headTilt * 0.78;
    this.bones.head.rotation.y = -sp.rotation.y * 0.65;

    this.bones.armR.sh.rotation.x = p.shF - Math.PI / 2;
    this.bones.armR.sh.rotation.z = -0.14;
    this.bones.armR.elbow.rotation.x = p.elF;
    this.bones.armR.hand.rotation.x = p.weapAng + Math.PI / 2;

    this.bones.armL.sh.rotation.x = p.shB - Math.PI / 2;
    this.bones.armL.sh.rotation.z = 0.14;
    this.bones.armL.elbow.rotation.x = p.elB;

    if (this.def.weaponType === 'staff') {
      const stretch = 1 + (p.weapReach || 0) * 0.016;
      this.bones.weapon.scale.set(1, stretch, 1);
    }

    this.bones.legR.hip.rotation.x = -p.thF;
    this.bones.legR.knee.rotation.x = p.knF;
    this.bones.legL.hip.rotation.x = -p.thB;
    this.bones.legL.knee.rotation.x = p.knB;

    const spdFactor = THREE.MathUtils.clamp(-f.vx * f.facing * 0.0022, -0.5, 0.85);
    this.bones.capeSegs.forEach((seg, i) => {
      seg.rotation.x = 0.22 + spdFactor * (0.45 + i * 0.2) + Math.sin(time * 5.2 + i * 0.9 + f.slot) * 0.14;
    });
    // Flowing split cloth drapes respond naturally to stride & kicks!
    this.bones.flapFront.rotation.x = -Math.max(0.08, Math.abs(p.thF) * 0.65 + 0.08);
    this.bones.flapBack.rotation.x = Math.max(0.10, Math.abs(p.thB) * 0.65 + 0.12);
    this.bones.tassets[0].rotation.z = -0.22 - Math.abs(p.thB) * 0.15;
    this.bones.tassets[1].rotation.z = 0.22 + Math.abs(p.thF) * 0.15;

    if (this.bones.halo) this.bones.halo.rotation.z = time * 0.9;
    if (this.bones.chakram) {
      this.bones.chakram.rotation.z = time * 5.2;
      this.bones.chakram.position.y = 0.68 + Math.sin(time * 3.5) * 0.06;
    }
    if (this.bones.tailSegs) {
      this.bones.tailSegs.forEach((seg, i) => {
        seg.rotation.x = 0.22 + Math.sin(time * 5.5 + i * 0.7) * 0.22;
      });
    }
    if (this.bones.plumes) {
      this.bones.plumes.forEach((pl, i) => {
        pl.rotation.x = -0.15 + spdFactor * 0.45 + Math.sin(time * 4.5 + i) * 0.12;
      });
    }

    const blocking = f.state === 'block' || f.state === 'blockstun';
    this.bones.shield.visible = blocking;
    if (blocking) {
      this.bones.shield.material.color.setHex(f.parryTimer > 0 ? 0xffe88a : (this.isShadowVisual ? 0x48d8ff : parseInt(this.def.accent.slice(1), 16)));
      this.bones.shield.material.opacity = f.parryTimer > 0 ? 0.56 : 0.28;
    }
  }
}
