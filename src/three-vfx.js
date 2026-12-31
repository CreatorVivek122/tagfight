/* Chhāyā Yuddh 3D — True 3D Shadow Fight 4 VFX (Starburst Flares, Feathered Slash Arcs, Shockwaves, Pillars & Sparks) */
import * as THREE from 'three';

const UNIT_SCALE = 0.0115;

export class VFXSystem3D {
  constructor(scene, textures) {
    this.scene = scene;
    this.flareTex = textures.flare;
    this.glowTex = textures.glow;
    this.slashTex = textures.slash;
    this.ringTex = textures.ring;
    this.pillarTex = textures.pillar;
    this.items = [];
    this.sparks = [];
    this.projMeshes = [];
    this.sparkGeo = new THREE.BoxGeometry(0.014, 0.014, 0.34);
  }

  /* Brilliant starburst flash right at exact 3D weapon contact point (trailer 00:30, 00:35, 00:58!) */
  spawnImpactFlare(x2d, y2d, colorHex, scale = 2.4) {
    const pos = new THREE.Vector3(x2d * UNIT_SCALE, -y2d * UNIT_SCALE, 0.45);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.flareTex,
      color: new THREE.Color(colorHex || '#ffd98a'),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 1,
      depthWrite: false
    }));
    sp.position.copy(pos);
    sp.scale.setScalar(scale * 0.45);
    sp.material.rotation = Math.random() * Math.PI;
    this.scene.add(sp);
    this.items.push({ obj: sp, life: 0.26, maxLife: 0.26, type: 'flare', targetScale: scale });

    // Local flash point light for authentic metallic bounce!
    const pl = new THREE.PointLight(new THREE.Color(colorHex || '#ffd98a'), 24, 7, 2);
    pl.position.copy(pos);
    this.scene.add(pl);
    this.items.push({ obj: pl, life: 0.14, maxLife: 0.14, type: 'light', baseInt: 24 });
  }

  spawnSparks(x2d, y2d, colorHex, count = 16) {
    const pos = new THREE.Vector3(x2d * UNIT_SCALE, -y2d * UNIT_SCALE, 0.22);
    const col = new THREE.Color(colorHex || '#ffd87a');
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        this.sparkGeo,
        new THREE.MeshBasicMaterial({ color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 1 })
      );
      m.position.copy(pos);
      const vx = (Math.random() - 0.5) * 10.5;
      const vy = 2.2 + Math.random() * 6.8;
      const vz = (Math.random() - 0.5) * 5.2;
      this.scene.add(m);
      this.sparks.push({ obj: m, vx, vy, vz, life: 0.34 + Math.random() * 0.28, maxLife: 0.62 });
    }
  }

  /* Feathered translucent crescent energy ribbon (zero flat cut-off beige donut!) */
  spawnSlashArc(pos3, facing, colorHex, scale = 1.0, tilt = 0) {
    const size = 2.15 * scale;
    const planeGeo = new THREE.PlaneGeometry(size, size);
    const mat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color: new THREE.Color(colorHex || '#ffe09a'),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const arc = new THREE.Mesh(planeGeo, mat);
    arc.position.set(pos3.x - facing * 0.12, Math.max(0.75, pos3.y - 0.12), 0.38);
    arc.scale.x = facing >= 0 ? 1 : -1;
    arc.rotation.z = tilt * facing + (facing >= 0 ? -0.25 : 0.25);
    this.scene.add(arc);
    this.items.push({ obj: arc, life: 0.20, maxLife: 0.20, type: 'slash', spin: facing * 3.4 });

    // Hot white-core leading edge echo
    const coreMat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const core = new THREE.Mesh(planeGeo.clone(), coreMat);
    core.position.copy(arc.position);
    core.position.z += 0.02;
    core.scale.set(arc.scale.x * 0.94, 0.94, 1);
    core.rotation.z = arc.rotation.z + facing * 0.12;
    this.scene.add(core);
    this.items.push({ obj: core, life: 0.14, maxLife: 0.14, type: 'slash', spin: facing * 3.8 });
  }

  /* Crisp feathered radial energy burst ring (replaces thick macaroni TorusGeometry!) */
  spawnRing(x2d, y2d, colorHex, radius2d = 120) {
    const r = radius2d * UNIT_SCALE;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 1.1, r * 1.1),
      new THREE.MeshBasicMaterial({
        map: this.ringTex,
        color: new THREE.Color(colorHex || '#ffe98a'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    plane.position.set(x2d * UNIT_SCALE, Math.max(0.95, -y2d * UNIT_SCALE), 0.36);
    this.scene.add(plane);
    this.items.push({ obj: plane, life: 0.36, maxLife: 0.36, type: 'ring' });

    // Subtle ground pressure ripple matching the burst!
    const gPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 1.2, r * 1.2),
      new THREE.MeshBasicMaterial({
        map: this.ringTex,
        color: new THREE.Color(colorHex || '#48d8ff'),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    gPlane.rotation.x = -Math.PI / 2;
    gPlane.position.set(x2d * UNIT_SCALE, 0.04, 0.05);
    this.scene.add(gPlane);
    this.items.push({ obj: gPlane, life: 0.44, maxLife: 0.44, type: 'groundWave' });
  }

  spawnAstra3D(ev) {
    const col = new THREE.Color(ev.color || '#48d8ff');
    const x = ev.x * UNIT_SCALE;
    const y = Math.max(0.1, -(ev.y || 0) * UNIT_SCALE);

    if (ev.type === 'pillar') {
      // Feathered soaring heavenly pillar (trailer 00:28 & 01:08!)
      const pOuter = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 15.0),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: col, transparent: true, opacity: 0.88,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      const pCore = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 15.0),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: 0xffffff, transparent: true, opacity: 0.96,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      pOuter.position.set(x, 7.2, 0.14);
      pCore.position.set(x, 7.2, 0.18);
      this.scene.add(pOuter, pCore);
      this.items.push({ obj: pOuter, life: 0.68, maxLife: 0.68, type: 'pillar' });
      this.items.push({ obj: pCore, life: 0.58, maxLife: 0.58, type: 'pillar' });

      // Ground crater bloom flare
      const gBurst = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.flareTex, color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95, depthWrite: false
      }));
      gBurst.position.set(x, 0.55, 0.42);
      gBurst.scale.set(4.8, 3.2, 1);
      this.scene.add(gBurst);
      this.items.push({ obj: gBurst, life: 0.54, maxLife: 0.54, type: 'flare', targetScale: 5.2 });

      const pl = new THREE.PointLight(col, 55, 18, 1.4);
      pl.position.set(x, 3.0, 1.4);
      this.scene.add(pl);
      this.items.push({ obj: pl, life: 0.62, maxLife: 0.62, type: 'light', baseInt: 55 });
      this.spawnRing(ev.x, -45, ev.color, 185);
    } else if (ev.type === 'beam') {
      const len = 12.5;
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 2.2),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: col, transparent: true, opacity: 0.88,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      const c = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 0.85),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: 0xffffff, transparent: true, opacity: 1,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      b.rotation.z = Math.PI / 2; c.rotation.z = Math.PI / 2;
      b.position.set(x + ev.dir * len * 0.5, y, 0.25);
      c.position.set(x + ev.dir * len * 0.5, y, 0.27);
      this.scene.add(b, c);
      this.items.push({ obj: b, life: 0.52, maxLife: 0.52, type: 'beam' });
      this.items.push({ obj: c, life: 0.46, maxLife: 0.46, type: 'beam' });
    } else if (ev.type === 'shockwave') {
      const wave = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({
          map: this.ringTex, color: col, transparent: true, opacity: 0.92,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      wave.rotation.x = -Math.PI / 2;
      wave.position.set(x, 0.08, 0.1);
      this.scene.add(wave);
      this.items.push({ obj: wave, life: 0.62, maxLife: 0.62, type: 'groundWave' });
    } else if (ev.type === 'slashLine') {
      const p1 = new THREE.Vector3(ev.x1 * UNIT_SCALE, 1.15, 0.35);
      const p2 = new THREE.Vector3(ev.x2 * UNIT_SCALE, 1.15, 0.35);
      const len = p1.distanceTo(p2) + 1.8;
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const sl = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 0.85),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: col, transparent: true, opacity: 0.95,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      sl.position.copy(mid);
      this.scene.add(sl);
      this.items.push({ obj: sl, life: 0.44, maxLife: 0.44, type: 'beam' });
    }
  }

  syncProjectiles(list) {
    while (this.projMeshes.length < list.length) {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true })
      );
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex, color: 0xffd080, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
      }));
      halo.scale.setScalar(1.3);

      // Dedicated real 3D flying Arrow mesh (for Arjun Gandiva U-attack & energy arrows!)
      const arrow = new THREE.Group();
      const aShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 1.05, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe99c })
      );
      aShaft.rotation.z = -Math.PI * 0.5;
      const aHead = new THREE.Mesh(
        new THREE.ConeGeometry(0.068, 0.30, 4),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      aHead.rotation.z = -Math.PI * 0.5;
      aHead.position.x = 0.62;
      const aTrail = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 1.55),
        new THREE.MeshBasicMaterial({
          map: this.pillarTex, color: 0x4ae8ff, transparent: true, opacity: 0.80,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        })
      );
      aTrail.rotation.z = Math.PI * 0.5;
      aTrail.position.x = -0.35;
      arrow.add(aShaft, aHead, aTrail);
      arrow.visible = false;

      grp.add(core, halo, arrow);
      grp.userData = { core, halo, arrow, aShaft, aTrail };
      this.scene.add(grp);
      this.projMeshes.push(grp);
    }
    for (let i = 0; i < this.projMeshes.length; i++) {
      const grp = this.projMeshes[i];
      if (i >= list.length) { grp.visible = false; continue; }
      const p = list[i];
      grp.visible = true;
      grp.position.set(p.x * UNIT_SCALE, Math.max(0.2, -p.y * UNIT_SCALE), 0.26);
      const col = new THREE.Color(p.color || '#ffd080');
      grp.userData.halo.material.color.copy(col);

      const isArrow = p.type === 'arrow';
      grp.userData.arrow.visible = isArrow;
      grp.userData.core.visible = !isArrow;
      if (isArrow) {
        grp.userData.arrow.scale.set(p.vx >= 0 ? 1.15 : -1.15, 1.15, 1.15);
        grp.userData.aShaft.material.color.copy(col);
        grp.userData.aTrail.material.color.copy(col);
        grp.userData.halo.scale.set(1.6, 0.55, 1);
      } else {
        grp.userData.core.material.color.copy(p.type === 'chakram' ? col : new THREE.Color(0xffffff));
      }
      if (p.type === 'chakram') {
        const s = p.radius * UNIT_SCALE * 3.2;
        grp.userData.core.scale.set(s, s, 0.25);
        grp.userData.core.rotation.z = p.spin;
        grp.userData.halo.scale.setScalar(s * 2.2);
      } else if (p.type === 'arrow') {
        grp.userData.core.scale.set(3.2, 0.26, 0.26);
        grp.userData.halo.scale.set(2.4, 0.8, 1);
      } else {
        const s = p.radius * UNIT_SCALE * 2.4;
        grp.userData.core.scale.setScalar(s);
        grp.userData.halo.scale.setScalar(s * 2.8);
      }
    }
  }

  clear() {
    this.items.forEach((it) => {
      this.scene.remove(it.obj);
      if (it.obj.geometry) it.obj.geometry.dispose();
      if (it.obj.material) it.obj.material.dispose();
    });
    this.items = [];
    this.sparks.forEach((s) => {
      this.scene.remove(s.obj);
      s.obj.material.dispose();
    });
    this.sparks = [];
    this.projMeshes.forEach((m) => { m.visible = false; });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      if (it.life <= 0) {
        this.scene.remove(it.obj);
        if (it.obj.geometry) it.obj.geometry.dispose();
        if (it.obj.material) it.obj.material.dispose();
        this.items.splice(i, 1);
        continue;
      }
      const t = it.life / it.maxLife;
      if (it.type === 'flare') {
        const s = it.targetScale * (0.45 + (1 - t) * 0.85);
        it.obj.scale.setScalar(s);
        it.obj.material.opacity = t;
      } else if (it.type === 'light') {
        it.obj.intensity = it.baseInt * t;
      } else if (it.type === 'slash') {
        it.obj.rotation.z += it.spin * dt;
        it.obj.material.opacity = Math.pow(t, 0.85) * 0.92;
      } else if (it.type === 'ring') {
        const s = 0.85 + (1 - t) * 2.15;
        it.obj.scale.setScalar(s);
        it.obj.material.opacity = t * 0.86;
      } else if (it.type === 'groundWave') {
        const s = 0.9 + (1 - t) * 3.4;
        it.obj.scale.set(s, s, 1);
        it.obj.material.opacity = t * 0.82;
      } else if (it.type === 'pillar') {
        it.obj.scale.x = Math.max(0.08, t * 1.15);
        it.obj.material.opacity = Math.min(1, t * 1.45);
      } else if (it.type === 'beam') {
        it.obj.scale.x = Math.max(0.08, t * 1.25);
        it.obj.material.opacity = Math.min(1, t * 1.4);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.obj);
        s.obj.material.dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 18 * dt;
      s.obj.position.x += s.vx * dt;
      s.obj.position.y += s.vy * dt;
      s.obj.position.z += s.vz * dt;
      if (s.obj.position.y < 0.04) {
        s.obj.position.y = 0.04;
        s.vy = -s.vy * 0.42;
        s.vx *= 0.72;
      }
      s.obj.lookAt(s.obj.position.x + s.vx, s.obj.position.y + s.vy, s.obj.position.z + s.vz);
      s.obj.material.opacity = s.life / s.maxLife;
    }
  }
}
