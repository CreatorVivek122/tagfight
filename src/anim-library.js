/* Chhāyā Yuddh — Shared Mixamo Animation Library Loader (chhaya_anims.bin + chhaya_anims.json) */
import * as THREE from 'three';

let _cachePromise = null;

export function loadAnimationLibrary(basePath = 'assets/models') {
  if (_cachePromise) return _cachePromise;
  _cachePromise = (async () => {
    const [jsonRes, binRes] = await Promise.all([
      fetch(`${basePath}/chhaya_anims.json`),
      fetch(`${basePath}/chhaya_anims.bin`),
    ]);
    if (!jsonRes.ok || !binRes.ok) {
      throw new Error(`Animation library fetch failed: json=${jsonRes.status} bin=${binRes.status}`);
    }
    const manifest = await jsonRes.json();
    const rawBuf = await binRes.arrayBuffer();
    const f32 = new Float32Array(rawBuf);
    return { manifest, f32 };
  })();
  return _cachePromise;
}

/**
 * Instantiate THREE.AnimationClip map scaled to a specific hero's Hips rest Y height (meters).
 * mixamorigHips.position tracks were stored normalized by X Bot hip height (104.27 cm).
 */
export function buildHeroClips(lib, heroHipY) {
  const { manifest, f32 } = lib;
  const out = {};
  const scaleY = Number.isFinite(heroHipY) && heroHipY > 0.2 ? heroHipY : 0.92;

  for (const [id, def] of Object.entries(manifest.clips)) {
    const tracks = [];
    for (const tr of def.tracks) {
      const times = f32.subarray(tr.t[0], tr.t[0] + tr.t[1]).slice();
      const vals = f32.subarray(tr.v[0], tr.v[0] + tr.v[1]).slice();
      if (tr.p === 'position') {
        for (let i = 0; i < vals.length; i++) vals[i] *= scaleY;
        tracks.push(new THREE.VectorKeyframeTrack(`${tr.b}.position`, times, vals));
      } else {
        tracks.push(new THREE.QuaternionKeyframeTrack(`${tr.b}.quaternion`, times, vals));
      }
    }
    const clip = new THREE.AnimationClip(id, def.duration, tracks);
    clip.userData = { loop: !!def.loop };
    out[id] = clip;
  }
  return out;
}

