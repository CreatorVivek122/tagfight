# Chhāyā Yuddh (छाया युद्ध)

**Shadow Duel of Mythic Legends** — A browser-playable 3D martial-arts fighting game built with **Three.js r188 (`0.188.0`) WebGL PBR**, inspired by *Shadow Fight 4: Arena* and starring **8 mythological warriors** from the *Mahabharata*, *Ramayana*, and *Journey to the West*.

Zero build step, zero CDN dependency (Three.js r188 is bundled locally in `vendor/three/`), **7/8 heroes live as full-color 1024×1024 PBR Mixamo-rigged 3D GLBs** driven by **63 packed mocap animations** (including victory dances), **4 painted 3D arenas**, **obsidian cyan-rim Shadow Form**, **procedural Web Audio SFX/music**, and **spoken hero victory/defeat dialogues**.

---

## Quick Start (Play Locally)

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open **http://127.0.0.1:8000** in any modern browser.
- **3D Asset Inspector:** http://127.0.0.1:8000/model-showcase.html

Deploy directly to **GitHub Pages**, **Vercel**, **Netlify**, or **itch.io** — no bundler or build step required.

---

## Roster & 3D Asset Status

| Hero | Faction | Signature Weapon | Chhāyā Astra | 3D Hero GLB | 3D Weapon GLB | HUD Portrait |
|---|---|---|---|---|---|---|
| **Arjun** (*Gandivadhari*) | DHANUR | Gandiva Bow-Blade | Pashupata Beam | `arjun_rigged.glb` | `weapon_gandiva_clean.glb` + summoned 3D arrows (`U` / `I`) | RGBA PNG |
| **Bheem** (*Vayu Putra*) | VIRA | Vayu Golden Gada | Vayu Shatter | `bheem_rigged.glb` | `weapon_gada_vayu_textured.glb` | RGBA PNG |
| **Duryodhan** (*Kaurava Sovereign*) | VIRA | Spiked Iron Gada | Kurukshetra Pralaya | `duryodhan_rigged.glb` | `weapon_gada_iron_textured.glb` | RGBA PNG |
| **Karna** (*Surya Putra*) | DHANUR | Vasavi Shakti Spear | Surya Stambha | `karna_rigged.glb` | `weapon_vasavi_spear_textured.glb` + solar halo | RGBA PNG |
| **Sahadev** (*Trikaldarshi*) | DHANUR | Khanda & Chakram | Nakshatra Storm | `sahadev_rigged.glb` | Procedural PBR *(ref saved)* | RGBA PNG |
| **Bali** (*King of Kishkindha*) | VEGA | Vajra Knuckle-Guards | Kishkindha Garjan | `bali_rigged.glb` | Procedural PBR *(ref saved)* | RGBA PNG |
| **Wukong** (*Great Sage / Wulong*) | VEGA | Ruyi Jingu Bang | Somersault Clone | `wukong_rigged.glb` | Procedural PBR *(ref saved)* | RGBA PNG |
| **Nakul** (*Ashwini Blade*) | VEGA | Twin Talwar Sabers | Ashwini Tempest | Procedural fallback *(ref saved)* | Procedural PBR *(ref saved)* | RGBA PNG |

All **17 / 17 reference sheets** (`8/8` unarmed A-pose heroes + `9/9` isolated upright weapons) are committed in `assets/refs/` so the remaining 6 PBR GLBs (`nakul`, `talwar`, `khanda`, `chakram`, `jingu_bang`, `vajra_gauntlet`) can be generated in one batch on **Colab T4** or **Kaggle GPU T4 x2**.

---

## Controls

### Single Player / 2P Player 2
| Action | Keys |
|---|---|
| Move / Auto-Block (hold Back) | `A` / `D` or `←` / `→` |
| Jump / Crouch (Low Block) | `W` / `↑` · `S` / `↓` |
| Dash / Evasive Roll (i-frames) | `E`, `C`, or double-tap Forward/Back |
| Light Attack (3-hit chain) | `J` (`→ + J` Advancing · `↓ + J` Low Poke) |
| Heavy Signature Strike | `K` (`→ + K` Lunge · `↓ + K` Sweep · `← + K` Launcher) |
| Kick / Close Throw | `L` |
| Ranged Astra / Summoned Arrow | `U` |
| Chhāyā Form + Mythic Astra (at 100%) | `I` or `Space` |
| Manual Guard / Perfect Parry | `Shift` |
| Cycle Victory Dance (on KO / Result screen) | `V` or click **Dance (V)** |
| Pause | `Esc` or `P` |

### 2P Local Versus — Player 1
- **Move / Jump / Crouch:** `W` `A` `S` `D` · **Dash:** `E`
- **Light / Heavy / Kick:** `F` / `G` / `H`
- **Ranged / Chhāyā / Parry:** `R` / `T` / `Q`

---

## Key Features

- **4 Modes:** Quick Duel, Arcade Tournament (4-stage ladder), 2P Local Versus, and Training Dojo (hitboxes, frame advantage, damage telemetry, Fill Chhāyā).
- **4 Cinematic 3D Arenas:** *Kurukshetra*, *Kishkindha*, *Swarga Sabha*, and *Kailash Peak* (`assets/arenas/*.jpg` + 3D floors, columns, lighting, particles, and Eclipse drops).
- **63 Packed Mixamo Animations (`assets/models/chhaya_anims.bin`, `1.3 MB`):** shared across all rigged fighters (`sword_idle`, `walk_f/b`, `crouch`, `block`, `jump`, `roll`, `dodge`, sword combos, heavy swings, kicks, uppercuts, `bow_draw`, `bow_shot`, magic casts, throws, hit reactions, knockdowns, wakeups, defeat, victory, plus **3 victory dance emotes**: `dance_bboy`, `dance_robot`, `dance_swing`).
- **Real-Time Foot Grounding:** `src/glb-fighter.js` locks each fighter's lowest boot/toe sole flush onto `y = 0.004m` every grounded frame across every animation.
- **Open-Stage Victory & Defeat Showcase:** 3.85s KO celebration window with slow-mo freeze, low-angle 3/4 Victory Orbit camera, transparent top/bottom Result frame (so the live Victory Dance stays unobstructed), and **spoken hero dialogues** via the Web Speech API (`speechSynthesis`) with per-hero pitch and rate.
- **Attack Clarity & VFX:** large feathered slash arcs, impact flares + local flash `PointLight`s, floating damage numbers (`-124`, `CRIT -164!`, `COUNTER`, `BLOCK`, `PARRY!`), defender hit flash & recoil nudge, heavy windup light telegraph, and Arjun's **summoned glowing 3D arrows** (`U` & `I`/`Space`).
- **Obsidian Chhāyā Shadow Form:** deep charcoal-obsidian silhouette with electric cyan rim `PointLight` (restores full-color PBR textures cleanly afterward).
- **Procedural Web Audio (`src/audio.js`):** tanpura drone, adaptive tabla/dholak percussion, weapon clashes, `hitImpact`, `crowdCheer`, `defeatBell`, `shankh`, and parry bells — zero external audio files.
- **Zero-404 Assets & Accessibility:** inline SVG favicon, responsive touch pad controls, Reduce Flashes / Reduce Motion toggles, and Mute/volume sliders.

---

## Reproducible 3D Character & Animation Procedure

Save/reproduce the full pipeline end-to-end (no paid Meshy/Tripo credits required):

### 1. Generate Unarmed A-Pose Hero & Isolated Weapon Reference Sheets
- All prompts live in [`tools/CHARACTER_AND_WEAPON_PROMPTS.md`](tools/CHARACTER_AND_WEAPON_PROMPTS.md).
- Heroes: full-body symmetrical front-facing A-pose, **empty open hands**, flat `#f0f0f0` studio backdrop.
- Weapons: straight vertical upright front view, flat `#f0f0f0` backdrop.
- Saved outputs: `assets/refs/*.jpg` (all 17/17 already in this repo).

### 2. Image-to-3D + 1024×1024 PBR Texturing (`tools/chhaya_3d_generator.ipynb`)
Run on **Google Colab (free T4 GPU)** or **Kaggle (free 2× T4 GPU, 30 hrs/week)**:
1. Open [`tools/chhaya_3d_generator.ipynb`](tools/chhaya_3d_generator.ipynb) and select a **T4 GPU** accelerator.
2. Cells 1–2 install `Tencent/Hunyuan3D-2` with the proven T4 / 12 GB RAM fixes:
   - `TORCH_CUDA_ARCH_LIST="7.5"`, `pybind11`, `xatlas`
   - Pinned `"transformers==4.49.0" "diffusers==0.32.2" "huggingface_hub<1.0"`
   - No `rembg` (avoids 977 MB ONNX OOM on 12 GB Colab RAM)
3. Cell 3 uploads JPGs from `assets/refs/`.
4. Cell 4 runs **Stage A (Shape + Decimate)** in an isolated subprocess with fast flood-fill + enclosed-pocket + floor-shadow cutout (`25,000` tris heroes / `8,000` tris weapons). *(For `weapon_chakram.jpg`, raise `min_area=5000` so the hollow center clears without touching silver rim highlights.)*
5. Cell 5 runs **Stage B (1024×1024 PBR Texture Bake)** in a fresh subprocess (`LowRAMPaintPipeline`, skipping `Light_Shadow_Remover` and patching `unet/modules.py` to stream `diffusion_pytorch_model.bin` via `mmap=True` to CUDA `fp16` with `assign=True`).
6. Cell 6 zips & downloads `*_textured.glb` into `assets/models/`.

*(Alternative zero-setup CLI for single assets via Hugging Face ZeroGPU: `tools/generate_3d_glb.py` — accepts optional `HF_TOKEN`.)*

### 3. Auto-Rig Hero GLBs Locally (`tools/rig_heroes_glb.py`)
Pure Python (`numpy`, `scipy`, `PIL`) — runs in ~3 seconds with no Blender or GPU:
```bash
python3 tools/rig_heroes_glb.py
```
- Strips flat studio floor-shadow triangles using geometry + texture luminance check
- Recenters each hero on real torso/hip center and grounds feet at `y = 0`
- Computes smooth welded vertex normals
- Fits the shared 22-bone `mixamorig` skeleton (`X Bot` local rest quaternions) with tight `±0.032` elbow hinges and region-masked KNN smoothing
- Lifts sculpted A-pose arms cleanly into native Mixamo T-pose via LBS
- Outputs `assets/models/<hero>_rigged.glb` preserving embedded 1024×1024 PBR textures

### 4. Pack Shared Mixamo Animation Library (`tools/build_animations.mjs`)
Download Mixamo combat packs (`FBX Binary`, `30 fps`, **`Without Skin`**, **`In Place`**) into `assets/movements/` (raw FBXs are `.gitignore`d to keep the repo lean) and run:
```bash
node tools/build_animations.mjs
```
- Uses Three.js `FBXLoader` in Node to parse 63 curated clips across 22 core bones
- Strips horizontal root-motion drift for crisp fighting-game hitbox alignment
- Ensures hemisphere-continuous quaternions & packs into `assets/models/chhaya_anims.bin` (`1.3 MB`) + `chhaya_anims.json` (`111 KB`)

### 5. Wire Any New Hero or Weapon into the Game
Add the rigged hero ID to `RIGGED_HERO_IDS` (and weapon GLB transform to `WEAPON_GLB_CONFIG`) in [`src/glb-fighter.js`](src/glb-fighter.js). Any hero without a `*_rigged.glb` automatically falls back to the procedural `Fighter3D` rig in `src/three-fighter.js`.

---

## Project Structure

```text
chhaya-yudh/
├── index.html                  # Main game shell, HUD, result frame & dialogs
├── model-showcase.html         # Standalone 3D GLB inspector
├── styles.css                  # Theme, responsive HUD, open victory/defeat frame
├── src/
│   ├── config.js               # Physics, round timing, input buffer, settings
│   ├── fighters.js             # 8-hero visual DNA, movesets, Astras & portraits
│   ├── arenas.js               # Arena metadata (required by engine/UI)
│   ├── audio.js                # Procedural Web Audio + Web Speech hero dialogues
│   ├── ai.js                   # Difficulty-scaled AI opponent
│   ├── engine.js               # Decoupled fixed-timestep (1/60s) combat engine
│   ├── ui.js                   # Screen routing, HUD, quotes & training bar
│   ├── anim-library.js         # Loads chhaya_anims.bin/json scaled to hip height
│   ├── glb-fighter.js          # Rigged PBR GLB fighters, grips, ground-lock, Shadow Form
│   ├── three-fighter.js        # Procedural 3D fallback rig (currently used by Nakul)
│   ├── three-arenas.js         # 4 3D PBR arenas + Eclipse lighting
│   ├── three-textures.js       # Procedural PBR & VFX canvas textures
│   ├── three-vfx.js            # Slash arcs, flares, sparks, sky-pillars, 3D arrows
│   └── three-main.js           # WebGLRenderer, bloom, dynamic & victory orbit camera
├── assets/
│   ├── arenas/                 # Painted 16:9 arena backdrops
│   ├── portraits/              # 8/8 uniform 160x160 RGBA transparent portraits
│   ├── models/                 # 7 rigged hero GLBs, 4+1 weapon GLBs, chhaya_anims.*
│   └── refs/                   # 17/17 A-pose hero & isolated weapon ref sheets
├── tools/
│   ├── chhaya_3d_generator.ipynb
│   ├── CHARACTER_AND_WEAPON_PROMPTS.md
│   ├── rig_heroes_glb.py
│   ├── build_animations.mjs
│   ├── cutout.py
│   └── generate_3d_glb.py
└── vendor/three/               # Local Three.js r188 (zero CDN dependency)
```

*(Earlier prototype files `src/main.js`, `src/phaser-scene.js`, `src/rig.js`, and `vendor/phaser.min.js` are unused by `index.html` and kept only as historical reference.)*

---

## Remaining Work / Next Steps

1. Bake the final 6 saved refs (`nakul_apose.jpg` + `talwar`, `khanda`, `chakram`, `jingu_bang`, `vajra_gauntlet`) on **Colab T4** or **Kaggle GPU T4 x2** and enable `nakul` + the 5 new weapon GLBs in `src/glb-fighter.js`.
2. Optional cosmetic polish: clean up Bali's minor inner-thigh/tail stretch on wide `walk_f` splits and Duryodhan's thin heel sliver.
3. Optional: add dedicated Mixamo Spear / Bo Staff clips for Karna and Wukong (repacks in ~3 seconds with `tools/build_animations.mjs`).
4. Final real-GPU / mobile / audio playtest pass before competition submission.
