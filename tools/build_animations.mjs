/* Chhāyā Yuddh — Pack curated Mixamo FBX clips into chhaya_anims.bin + chhaya_anims.json
 * Uses Three.js r188 FBXLoader in Node (zero Blender / zero GPU / zero uploads).
 * Extracts the 22 core mixamorig bones, strips horizontal root drift (in-place fighting game physics),
 * and stores Hips.position normalized to X Bot hip height (104.27 cm).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

if (!globalThis.window) globalThis.window = globalThis;
if (!globalThis.self) globalThis.self = globalThis;
if (!globalThis.document) {
  globalThis.document = {
    createElementNS: () => ({ style: {} }),
    createElement: () => ({ style: {} }),
  };
}
if (!globalThis.URL.createObjectURL) globalThis.URL.createObjectURL = () => 'blob:dummy';
if (!globalThis.URL.revokeObjectURL) globalThis.URL.revokeObjectURL = () => {};

const THREE = await import('/home/cwd/.gemini/antigravity/brain/1044bfe7-4747-40aa-b97d-c9f2296d08af/scratch/three-pkg/node_modules/three/build/three.module.js');
const { FBXLoader } = await import('/home/cwd/.gemini/antigravity/brain/1044bfe7-4747-40aa-b97d-c9f2296d08af/scratch/three-pkg/node_modules/three/examples/jsm/loaders/FBXLoader.js');

const ROOT = '/home/cwd/CWD Company Projects/practice_projects/games/chhaya-yudh';
const MOV = path.join(ROOT, 'assets/movements');
const EXT = '/home/cwd/.gemini/antigravity/brain/1044bfe7-4747-40aa-b97d-c9f2296d08af/scratch/mixamo_ext';
const OUT_DIR = path.join(ROOT, 'assets/models');
fs.mkdirSync(EXT, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const XBOT_HIP_Y = 104.2749;
const CORE_BONES = new Set([
  'mixamorigHips',
  'mixamorigSpine', 'mixamorigSpine1', 'mixamorigSpine2',
  'mixamorigNeck', 'mixamorigHead',
  'mixamorigLeftShoulder', 'mixamorigLeftArm', 'mixamorigLeftForeArm', 'mixamorigLeftHand',
  'mixamorigRightShoulder', 'mixamorigRightArm', 'mixamorigRightForeArm', 'mixamorigRightHand',
  'mixamorigLeftUpLeg', 'mixamorigLeftLeg', 'mixamorigLeftFoot', 'mixamorigLeftToeBase',
  'mixamorigRightUpLeg', 'mixamorigRightLeg', 'mixamorigRightFoot', 'mixamorigRightToeBase',
]);

// Extract zip packs once into EXT/packs/<pack>/
const ZIPS = [
  'Lite Magic Pack.zip',
  'Lite Sword and Shield Pack.zip',
  'Longbow Locomotion Pack.zip',
  'Magic Spell Pack.zip',
  'Pro Longbow Pack.zip',
  'Sword and Shield Pack.zip',
];
for (const z of ZIPS) {
  const dest = path.join(EXT, 'packs', z.replace('.zip', ''));
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
    execFileSync('python3', ['-c',
      'import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])',
      path.join(MOV, z), dest
    ]);
  }
}

const pZip = (pack, file) => path.join(EXT, 'packs', pack, file);
const pMov = (file) => path.join(MOV, file);

// [clipId, absolutePath, loop, keepXZBob]
// keepXZBob=false strips horizontal X/Z completely for crisp arena hitbox alignment!
// keepXZBob=true keeps subtle sway (useful for dances/victory idle).
const CLIPS = [
  // Core stances & locomotion
  ['idle',          pMov('Idle.fbx'), true, false],
  ['fight_idle',    pMov('Fight Idle.fbx'), true, false],
  ['fight_idle_2',  pMov('Fighting Idle.fbx'), true, false],
  ['intro',         pMov('Entry.fbx'), false, false],
  ['idle_to_fight', pMov('Standing Idle To Fight Idle.fbx'), false, false],
  ['walk_f',        pMov('Walk Forward.fbx'), true, false],
  ['walk_b',        pMov('Walking Backwards.fbx'), true, false],
  ['crouch',        pMov('Crouch Idle.fbx'), true, false],
  ['block',         pMov('Blocking.fbx'), true, false],
  ['crouch_block',  pMov('Sword And Shield Crouch Block Idle.fbx'), true, false],
  ['block_react',   pMov('Sword And Shield Crouch Block.fbx'), false, false],
  ['jump',          pMov('Jumping.fbx'), false, false],
  ['dodge_f',       pMov('Dodging.fbx'), false, false],
  ['dodge_b',       pMov('Dodging (1).fbx'), false, false],
  ['roll',          pMov('Corkscrew Evade.fbx'), false, false],
  ['evade_air',     pMov('Aerial Evade.fbx'), false, false],

  // Unarmed / Bali / shared kicks & launchers
  ['boxing',        pMov('Boxing.fbx'), false, false],
  ['punch_1',       pMov('Punching.fbx'), false, false],
  ['headbutt',      pMov('Headbutt.fbx'), false, false],
  ['uppercut',      pMov('Uppercut.fbx'), false, false],
  ['uppercut_big',  pMov('Surprise Uppercut.fbx'), false, false],
  ['kick_low',      pMov('Standing Melee Kick.fbx'), false, false],
  ['kick_mma',      pMov('Mma Kick.fbx'), false, false],
  ['kick_high',     pMov('Roundhouse Kick.fbx'), false, false],
  ['kick_roll',     pMov('Roll Kicking.fbx'), false, false],

  // Heavy Gada / 2H swings
  ['great_slash',   pMov('Great Sword Slash.fbx'), false, false],
  ['sword_power',   pMov('Sword And Shield Power Up.fbx'), false, false],

  // Sword & Shield Pack (Without Skin — ultra lean!)
  ['sword_idle',    pZip('Sword and Shield Pack', 'sword and shield idle.fbx'), true, false],
  ['sword_walk',    pZip('Sword and Shield Pack', 'sword and shield walk.fbx'), true, false],
  ['sword_atk_1',   pZip('Sword and Shield Pack', 'sword and shield attack.fbx'), false, false],
  ['sword_atk_2',   pZip('Sword and Shield Pack', 'sword and shield attack (2).fbx'), false, false],
  ['sword_atk_3',   pZip('Sword and Shield Pack', 'sword and shield attack (3).fbx'), false, false],
  ['sword_atk_4',   pZip('Sword and Shield Pack', 'sword and shield attack (4).fbx'), false, false],
  ['sword_slash_1', pZip('Sword and Shield Pack', 'sword and shield slash.fbx'), false, false],
  ['sword_slash_2', pZip('Sword and Shield Pack', 'sword and shield slash (2).fbx'), false, false],
  ['sword_slash_3', pZip('Sword and Shield Pack', 'sword and shield slash (3).fbx'), false, false],
  ['sword_block',   pZip('Sword and Shield Pack', 'sword and shield block idle.fbx'), true, false],
  ['sword_block_hit', pZip('Sword and Shield Pack', 'sword and shield block.fbx'), false, false],
  ['sword_kick',    pZip('Sword and Shield Pack', 'sword and shield kick.fbx'), false, false],
  ['sword_cast',    pZip('Sword and Shield Pack', 'sword and shield casting.fbx'), false, false],

  // Pro Longbow Pack (Arjun!)
  ['bow_idle',      pZip('Pro Longbow Pack', 'standing idle 01.fbx'), true, false],
  ['bow_draw',      pZip('Pro Longbow Pack', 'standing draw arrow.fbx'), false, false],
  ['bow_overdraw',  pZip('Pro Longbow Pack', 'standing aim overdraw.fbx'), false, false],
  ['bow_recoil',    pZip('Pro Longbow Pack', 'standing aim recoil.fbx'), false, false],
  ['bow_shot',      pMov('Shooting Arrow.fbx'), false, false],

  // Magic / Shadow Astra casts
  ['magic_1h',      pZip('Magic Spell Pack', 'Standing 1H Magic Attack 01.fbx'), false, false],
  ['magic_1h_2',    pZip('Magic Spell Pack', 'Standing 1H Magic Attack 02.fbx'), false, false],
  ['magic_2h',      pZip('Magic Spell Pack', 'Standing 2H Magic Attack 01.fbx'), false, false],
  ['magic_area',    pZip('Magic Spell Pack', 'Standing 2H Magic Area Attack 01.fbx'), false, false],
  ['cast_1h',       pZip('Magic Spell Pack', 'standing 1H cast spell 01.fbx'), false, false],

  // Throws, hits, knockdowns, wakeups, end states
  ['throw_agg',     pMov('Shoulder Throw, Aggressor.fbx'), false, false],
  ['throw_vic',     pMov('Shoulder Throw, Victim.fbx'), false, false],
  ['hit_light',     pMov('Reaction.fbx'), false, false],
  ['hit_heavy',     pMov('Standing React Large From Right.fbx'), false, false],
  ['hit_uppercut',  pMov('Receiving An Uppercut.fbx'), false, false],
  ['stunned',       pMov('Stunned.fbx'), true, false],
  ['knockdown',     pMov('Knocked Down.fbx'), false, false],
  ['death',         pMov('Dying Backwards.fbx'), false, false],
  ['wakeup',        pMov('Getting Up.fbx'), false, false],
  ['victory',       pMov('Victory Idle.fbx'), true, false],
  ['defeat',        pMov('Defeated.fbx'), false, false],
  ['defeat_idle',   pMov('Defeat Idle.fbx'), true, false],

  // Victory Dance Emotes (requested by user!)
  ['dance_bboy',    pMov('Bboy Hip Hop Move.fbx'), true, true],
  ['dance_robot',   pMov('Robot Hip Hop Dance.fbx'), true, true],
  ['dance_swing',   pMov('Swing Dancing.fbx'), true, true],
];

const loader = new FBXLoader();
const floatChunks = [];
let floatOffset = 0;
const manifest = {
  version: 1,
  hipRefY: XBOT_HIP_Y,
  bones: Array.from(CORE_BONES),
  clips: {},
};

function pushF32(arr) {
  const f = arr instanceof Float32Array ? arr : new Float32Array(arr);
  const off = floatOffset;
  floatChunks.push(Buffer.from(f.buffer, f.byteOffset, f.byteLength));
  floatOffset += f.length;
  return [off, f.length];
}

// Target <= 20 fps for lean compact downloads (still smooth with linear/slerp interpolation in Three.js!)
function resampleTimes(times, values, stride, maxFps = 20) {
  const dur = times[times.length - 1];
  if (dur <= 0 || times.length <= 2) return { times, values };
  const targetStep = 1 / maxFps;
  const keepIdx = [0];
  let lastT = times[0];
  for (let i = 1; i < times.length - 1; i++) {
    if (times[i] - lastT >= targetStep - 1e-4) {
      keepIdx.push(i);
      lastT = times[i];
    }
  }
  keepIdx.push(times.length - 1);
  if (keepIdx.length === times.length) return { times, values };
  const nt = new Float32Array(keepIdx.length);
  const nv = new Float32Array(keepIdx.length * stride);
  for (let i = 0; i < keepIdx.length; i++) {
    const k = keepIdx[i];
    nt[i] = times[k];
    for (let s = 0; s < stride; s++) nv[i * stride + s] = values[k * stride + s];
  }
  return { times: nt, values: nv };
}

let okCount = 0;
for (const [id, filePath, loop, keepXZBob] of CLIPS) {
  if (!fs.existsSync(filePath)) {
    console.warn(`[MISS] ${id}: ${filePath}`);
    continue;
  }
  const raw = fs.readFileSync(filePath);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let g;
  try {
    g = loader.parse(ab, '');
  } catch (e) {
    console.warn(`[ERR] ${id}: ${e.message}`);
    continue;
  }
  // Pick the animation with the most tracks & non-zero duration
  const anim = (g.animations || []).filter(a => a.duration > 0.05).sort((a, b) => b.tracks.length - a.tracks.length)[0];
  if (!anim) {
    console.warn(`[EMPTY] ${id}`);
    continue;
  }

  const tracksOut = [];
  for (const tr of anim.tracks) {
    const dot = tr.name.lastIndexOf('.');
    const bone = tr.name.slice(0, dot);
    const prop = tr.name.slice(dot + 1);
    if (!CORE_BONES.has(bone)) continue;
    if (prop !== 'quaternion' && !(bone === 'mixamorigHips' && prop === 'position')) continue;

    const stride = prop === 'quaternion' ? 4 : 3;
    const { times, values } = resampleTimes(tr.times, tr.values, stride, 20);
    // Sanitize NaNs & normalize quaternions / root position
    const cleanVals = new Float32Array(values.length);
    if (prop === 'position') {
      const x0 = values[0], z0 = values[2];
      for (let i = 0; i < times.length; i++) {
        const vx = values[i * 3], vy = values[i * 3 + 1], vz = values[i * 3 + 2];
        if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)) continue;
        cleanVals[i * 3]     = keepXZBob ? (vx - x0) / XBOT_HIP_Y : 0;
        cleanVals[i * 3 + 1] = vy / XBOT_HIP_Y;
        cleanVals[i * 3 + 2] = keepXZBob ? (vz - z0) / XBOT_HIP_Y : 0;
      }
    } else {
      for (let i = 0; i < times.length; i++) {
        let qx = values[i * 4], qy = values[i * 4 + 1], qz = values[i * 4 + 2], qw = values[i * 4 + 3];
        const len = Math.hypot(qx, qy, qz, qw);
        if (!Number.isFinite(len) || len < 1e-6) { qx = 0; qy = 0; qz = 0; qw = 1; }
        else { qx /= len; qy /= len; qz /= len; qw /= len; }
        // Hemisphere continuity so slerp never flips 360°
        if (i > 0) {
          const prevDot =
            cleanVals[(i - 1) * 4] * qx +
            cleanVals[(i - 1) * 4 + 1] * qy +
            cleanVals[(i - 1) * 4 + 2] * qz +
            cleanVals[(i - 1) * 4 + 3] * qw;
          if (prevDot < 0) { qx = -qx; qy = -qy; qz = -qz; qw = -qw; }
        }
        cleanVals[i * 4] = qx; cleanVals[i * 4 + 1] = qy; cleanVals[i * 4 + 2] = qz; cleanVals[i * 4 + 3] = qw;
      }
    }
    const [tOff, tLen] = pushF32(times);
    const [vOff, vLen] = pushF32(cleanVals);
    tracksOut.push({ b: bone, p: prop, t: [tOff, tLen], v: [vOff, vLen] });
  }

  manifest.clips[id] = {
    duration: +anim.duration.toFixed(4),
    loop,
    tracks: tracksOut,
  };
  okCount++;
  console.log(`[OK] ${id.padEnd(18)} dur=${anim.duration.toFixed(2)}s tracks=${tracksOut.length} loop=${loop}`);
}

const binBuf = Buffer.concat(floatChunks);
const binPath = path.join(OUT_DIR, 'chhaya_anims.bin');
const jsonPath = path.join(OUT_DIR, 'chhaya_anims.json');
fs.writeFileSync(binPath, binBuf);
fs.writeFileSync(jsonPath, JSON.stringify(manifest));
console.log(`\nPACKED ${okCount} clips -> ${binPath} (${(binBuf.length / 1024 / 1024).toFixed(2)} MB) + manifest (${(fs.statSync(jsonPath).size / 1024).toFixed(1)} KB)`);

