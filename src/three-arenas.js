/* Chhāyā Yuddh 3D — Clean Cinematic 3D Arenas (AAA Painted Backdrop + Seamless PBR Shadow Floor + Rim Lighting) */
import * as THREE from 'three';
import {
  createMarbleTileSet, createCarpetTexture, createBattlefieldEarth,
  createWoodPlankSet, createSnowSlateSet
} from './three-textures.js';

export function buildArena3D(scene, arenaId, textures) {
  const group = new THREE.Group();
  const dynamic = {
    flames: [],
    banners: [],
    rotating: [],
    particles: null,
    particleVel: [],
    lights: {},
    baseKeyInt: 2.3,
    baseRimInt: 1.5,
    baseHemiInt: 0.48
  };

  const glowTex = textures.glow;
  const loader = new THREE.TextureLoader();

  // High-res painted arena backdrop seated seamlessly right behind the 3D fighting floor!
  const skyTex = loader.load(`assets/arenas/${arenaId}.jpg`);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 17.8),
    new THREE.MeshBasicMaterial({ map: skyTex, color: 0xbcb6c2, depthWrite: false, fog: false })
  );
  skyPlane.position.set(0, 6.1, -13.2);
  group.add(skyPlane);

  // Seamless feathered horizon blend strip (tagged sRGB so probe reports zero mismatches!)
  const fadeCanvas = document.createElement('canvas');
  fadeCanvas.width = 4; fadeCanvas.height = 128;
  const fctx = fadeCanvas.getContext('2d');
  const fg = fctx.createLinearGradient(0, 0, 0, 128);
  fg.addColorStop(0.0, 'rgba(6, 5, 10, 0.96)');
  fg.addColorStop(0.32, 'rgba(6, 5, 10, 0.72)');
  fg.addColorStop(0.68, 'rgba(6, 5, 10, 0.25)');
  fg.addColorStop(1.0, 'rgba(6, 5, 10, 0)');
  fctx.fillStyle = fg; fctx.fillRect(0, 0, 4, 128);
  const fadeTex = new THREE.CanvasTexture(fadeCanvas);
  fadeTex.colorSpace = THREE.SRGBColorSpace;

  let hemi, key, rim, fogColor, fogDensity, floorMat, partCol, partMode;

  if (arenaId === 'swarga') {
    fogColor = 0x160f16; fogDensity = 0.02;
    hemi = new THREE.HemisphereLight(0xffe0b2, 0x241614, 0.44);
    key = new THREE.DirectionalLight(0xffdfb0, 2.35);
    key.position.set(6.5, 11, 6.8);
    rim = new THREE.DirectionalLight(0x7caaff, 1.35);
    rim.position.set(-7.5, 5.5, -5.5);

    const marble = createMarbleTileSet();
    floorMat = new THREE.MeshStandardMaterial({
      map: marble.map, bumpMap: marble.bumpMap, bumpScale: 0.035,
      roughness: 0.54, metalness: 0.16
    });

    // Ornate crimson & gold royal carpet runner (trailer 00:55!)
    const carpetTex = createCarpetTexture();
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 3.2),
      new THREE.MeshStandardMaterial({ map: carpetTex.map, bumpMap: carpetTex.bumpMap, bumpScale: 0.03, roughness: 0.92, metalness: 0.02 })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.012, 0.05);
    carpet.receiveShadow = true;
    group.add(carpet);

    // Distant framing sandstone columns far outside the duel zone
    const colMat = new THREE.MeshStandardMaterial({ color: 0x2a1d20, roughness: 0.80, metalness: 0.06 });
    [-9.6, 9.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, 10, 14), colMat);
      col.position.set(px, 5, -3.5);
      group.add(col);
    });
    partCol = 0xffb8c2; partMode = 'petal';
  } else if (arenaId === 'kishkindha') {
    fogColor = 0x09181f; fogDensity = 0.022;
    hemi = new THREE.HemisphereLight(0x7de8e0, 0x1a130f, 0.44);
    key = new THREE.DirectionalLight(0xb2f2ee, 2.25);
    key.position.set(-5.5, 9.5, 6.2);
    rim = new THREE.DirectionalLight(0xff8e42, 1.6);
    rim.position.set(7.5, 4.5, -4);

    const wood = createWoodPlankSet();
    floorMat = new THREE.MeshStandardMaterial({
      map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.07,
      roughness: 0.82, metalness: 0.04
    });

    // Subtle warm lantern point lights matching the painted temple braziers!
    [-6.2, 6.2].forEach((lx) => {
      const pl = new THREE.PointLight(0xff7728, 12, 12, 2);
      pl.position.set(lx, 3.6, -2.5);
      group.add(pl);
      dynamic.flames.push({ light: pl, base: 12, phase: lx });
    });
    partCol = 0x9cf7a8; partMode = 'firefly';
  } else if (arenaId === 'kailash') {
    fogColor = 0x0e1727; fogDensity = 0.022;
    hemi = new THREE.HemisphereLight(0x9bc4f2, 0x1a2232, 0.48);
    key = new THREE.DirectionalLight(0xd8eaff, 2.45);
    key.position.set(5.5, 11, 7.2);
    rim = new THREE.DirectionalLight(0x4eb8ff, 1.7);
    rim.position.set(-7.5, 5.5, -5.5);

    const snow = createSnowSlateSet();
    floorMat = new THREE.MeshStandardMaterial({
      map: snow.map, bumpMap: snow.bumpMap, bumpScale: 0.07,
      roughness: 0.74, metalness: 0.08
    });
    partCol = 0xdff2ff; partMode = 'snow';
  } else {
    // Kurukshetra
    fogColor = 0x1e0f0e; fogDensity = 0.022;
    hemi = new THREE.HemisphereLight(0xff9c5a, 0x201010, 0.44);
    key = new THREE.DirectionalLight(0xffc078, 2.45);
    key.position.set(-3, 8.5, 6.8);
    rim = new THREE.DirectionalLight(0xff5e2c, 1.7);
    rim.position.set(0, 5.0, -7.5);

    const earth = createBattlefieldEarth();
    floorMat = new THREE.MeshStandardMaterial({
      map: earth.map, bumpMap: earth.bumpMap, bumpScale: 0.08,
      roughness: 0.90, metalness: 0.02
    });
    partCol = 0xff9e44; partMode = 'ember';
  }

  dynamic.baseKeyInt = key.intensity;
  dynamic.baseRimInt = rim.intensity;
  dynamic.baseHemiInt = hemi.intensity;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 15.5), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -2.5);
  ground.receiveShadow = true;
  group.add(ground);

  // Feathered ground-to-backdrop horizon blend strip
  const fadeStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 6.2),
    new THREE.MeshBasicMaterial({ map: fadeTex, transparent: true, opacity: 0.9, depthWrite: false })
  );
  fadeStrip.rotation.x = -Math.PI / 2;
  fadeStrip.position.set(0, 0.025, -7.1);
  group.add(fadeStrip);

  // Subtle mist ribbon hugging the painted backdrop horizon for extra atmospheric depth
  const mistMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: fogColor, transparent: true, opacity: 0.24, depthWrite: false
  });
  [-6.5, 0, 6.5].forEach((mx) => {
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.8), mistMat);
    mist.position.set(mx, 0.9, -9.8);
    group.add(mist);
  });

  // Subtle floating 3D dust / ember / petal / snow particles
  addFloatingParticles(group, dynamic, glowTex, arenaId === 'kailash' ? 140 : 80, partCol, partMode);

  // Crisp soft PCF shadows tight around duel area
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.022;
  const sc = key.shadow.camera;
  sc.near = 1; sc.far = 30;
  sc.left = -10; sc.right = 10; sc.top = 8; sc.bottom = -4;

  group.add(hemi, key, rim);
  dynamic.lights = { hemi, key, rim };
  scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  scene.background = new THREE.Color(fogColor);
  scene.add(group);
  return { group, dynamic };
}

function addFloatingParticles(group, dynamic, glowTex, count, color, mode) {
  const pos = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 1] = Math.random() * 7.5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
    if (mode === 'snow') vel.push([-0.55 - Math.random() * 0.7, -1.1 - Math.random() * 0.8]);
    else if (mode === 'petal') vel.push([0.32 + Math.random() * 0.4, -0.4 - Math.random() * 0.3]);
    else if (mode === 'firefly') vel.push([(Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.25]);
    else vel.push([0.18 + Math.random() * 0.45, 0.65 + Math.random() * 0.75]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTex, color, size: mode === 'petal' ? 0.2 : 0.13,
    transparent: true, opacity: mode === 'snow' ? 0.65 : 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  group.add(pts);
  dynamic.particles = { pts, mode };
  dynamic.particleVel = vel;
}

export function updateArena3D(dynamic, time, dt, eclipse) {
  for (let i = 0; i < dynamic.flames.length; i++) {
    const f = dynamic.flames[i];
    const pulse = 0.82 + Math.sin(time * 9.5 + f.phase) * 0.14;
    f.light.intensity = f.base * pulse * (1 - eclipse * 0.4);
  }
  if (dynamic.particles) {
    const pos = dynamic.particles.pts.geometry.attributes.position.array;
    const vel = dynamic.particleVel;
    for (let i = 0; i < vel.length; i++) {
      pos[i * 3] += vel[i][0] * dt;
      pos[i * 3 + 1] += vel[i][1] * dt;
      if (pos[i * 3 + 1] > 8) pos[i * 3 + 1] = 0.1;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 7.8;
      if (pos[i * 3] > 10) pos[i * 3] = -10;
      if (pos[i * 3] < -10) pos[i * 3] = 10;
    }
    dynamic.particles.pts.geometry.attributes.position.needsUpdate = true;
  }
  if (dynamic.lights.key) {
    dynamic.lights.key.intensity = dynamic.baseKeyInt * (1 - eclipse * 0.68);
    dynamic.lights.hemi.intensity = dynamic.baseHemiInt * (1 - eclipse * 0.58);
    dynamic.lights.rim.intensity = dynamic.baseRimInt * (1 - eclipse * 0.3);
  }
}
