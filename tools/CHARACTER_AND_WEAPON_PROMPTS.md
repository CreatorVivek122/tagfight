# Chhāyā Yuddh — 3D Character & Weapon Asset Pack Guide

Use this exact workflow to get **Shadow Fight 4–level textured, rigged 3D warriors and separate weapons** with **zero Meshy/Tripo credits**, using our free Colab T4 notebook [chhaya_3d_generator.ipynb](chhaya_3d_generator.ipynb).

> **Golden Rule for Fighting-Game Rigging:**
> Never generate a hero holding a weapon in a battle pose (like `karna_idle.png`) for your final playable fighter — the weapon fuses into the hands and blocks Mixamo auto-rigging.
> Always generate **1 unarmed A-pose hero PNG** + **1 separate straight weapon PNG**.

---

## Step 1 — Generate Clean Unarmed A-Pose Concept PNGs (for all 8 Heroes)

Paste these into **any free image generator** (Gemini, ChatGPT, Ideogram, Playground, etc.), save with transparent or plain light-gray background (`#f0f0f0`), full body **head-to-boots visible with margin**:

### Shared A-Pose Style Suffix (append to every hero prompt)
> `full body 3D game character turn-sheet front view, neutral symmetrical A-pose, standing straight, arms extended 35 degrees outward away from torso, empty open hands with fingers separated, NO weapon, NO shield, NO floating effects, feet flat slightly apart, orthographic camera, soft even studio lighting, plain flat #f0f0f0 solid background, realistic PBR materials, sculpted Indian epic armor craftsmanship, inspired by AAA 3D fighting games`

1. **`arjun_apose.png`** (*Gandivadhari*)
   > Ancient Indian warrior prince Arjun from Mahabharata, athletic agile build, royal blue and ivory tucked Kachchha dhoti, lightweight sleek silver-steel celestial Kavacha breastplate engraved with lightning motifs, tall silver Kirita Mukut crown with a small teal peacock plume, leather archery bracer and thumb guard, dark shoulder-length hair tied back, clean determined face, `[Shared A-Pose Style Suffix]`
2. **`bheem_apose.png`** (*Vayu Putra*)
   > Ancient Indian titan warrior Bheem from Mahabharata, massive muscular broad-shouldered build, bare sculpted chest with studded brown leather X-harness and bronze medallion, heavy tiger-embossed antique bronze shoulder pauldrons, thick iron forearm bracers, crimson and saffron tucked Kachchha dhoti with heavy leather thigh guards (Uru-raksha), sturdy iron shin greaves and worn leather boots, thick beard, compact bronze fighter helmet-circlet, `[Shared A-Pose Style Suffix]`
3. **`duryodhan_apose.png`** (*Kaurava Sovereign*)
   > Imposing armored ancient Indian prince Duryodhan from Mahabharata, broad heavy regal build, blackened-steel Kavacha plate armor inlaid with heavy gold filigree and emerald gems, sharp layered shoulder pauldrons, tall aggressive multi-tiered golden Hastinapura imperial crown, deep maroon and royal purple brocade dhoti with gold belt, trimmed dark beard, stern expression, `[Shared A-Pose Style Suffix]`
4. **`nakul_apose.png`** (*Ashwini Blade*)
   > Sleek agile ancient Indian swordsman Nakul from Mahabharata, lean athletic runner build, cavalry-style bronze and dark indigo lamellar scale armor, flowing cobalt silk waist sashes tucked tightly, subtle winged silver-steel brow helm, minimal gold armlets, sharp handsome clean-shaven face, dark leather riding boots, `[Shared A-Pose Style Suffix]`
5. **`sahadev_apose.png`** (*Trikaldarshi*)
   > Mystic warrior-sage Sahadev from Mahabharata, lean balanced build, dark violet and gunmetal armor plates etched with silver astrological star-chart patterns, wooden prayer-bead mala necklace, layered royal plum cloth waist drapes, lunar crescent silver brow circlet, calm intense expression, leather boots, `[Shared A-Pose Style Suffix]`
6. **`bali_apose.png`** (*King of Kishkindha*)
   > Regal mythological Vanara monkey-king Bali from Ramayana, tall muscular humanoid-primate titan build, russet-brown furred shoulders and arms, ornate golden plate armor with ape-lion crests, glowing golden Indra pendant amulet centered on chest, braided hair with gold rings, compact golden crown, crimson and gold Kishkindha dhoti, long curved tail tucked gently behind legs, heavy bronze ankle guards, `[Shared A-Pose Style Suffix]`
7. **`karna_apose.png`** (*Surya Putra*)
   > Noble ancient Indian warrior Karna from Mahabharata, heroic athletic build, gleaming ivory-gold natural sunburst Kavacha breastplate seamlessly contoured to chest, ornate circular gold Kundala earrings, sunburst Mukut crown (NO floating ring halo behind head so it rigs cleanly — attach rotating 3D halo in Three.js!), rich crimson and saffron tucked silk dhoti with gold tassels, sculpted golden greaves and curled warrior boots, neat beard, `[Shared A-Pose Style Suffix]`
8. **`wukong_apose.png`** (*Great Sage / Wulong*)
   > Mythological Monkey King Sun Wukong, nimble muscular humanoid-primate warrior, amber-orange fur, crimson silk tunic beneath intricate golden scale chainmail, tiger-skin waist skirt bound with dark leather belt, golden Jingu fillet headband (compact, NO long bending feathers yet — attach dynamic animated plumes in Three.js!), layered gold forearm bracers and agile boots, tail behind legs, `[Shared A-Pose Style Suffix]`

*(Keep Karna's glowing solar halo, Sahadev's orbiting Chakram, and Wukong's sweeping pheasant plumes as **separate Three.js animated attachments** — they spin/sway dynamically instead of bending rigidly with the skeleton!)*

---

## Step 2 — Generate Separate Weapon PNGs (1-to-1 Props)

Use this shared suffix:
> `single isolated 3D game weapon asset, straight vertical upright front view centered in frame, NO hand holding it, NO character, NO background effects, plain flat #f0f0f0 solid background, realistic PBR engraved metal and wood textures, crisp edges`

- **`weapon_gandiva.png`** — Ornate golden double-recurve Indian bow *Gandiva* with carved ivory grip riser, lotus tips, and sapphire inlays (no arrow, upright vertical)
- **`weapon_gada_vayu.png`** — Heavy royal golden lotus-fluted Indian mace *Gada* with ribbed bulbous head, ornate grip shaft, and pointed brass finial tip
- **`weapon_gada_iron.png`** — Brutal dark blackened-iron spiked Indian war mace *Gada* with gold filigree collar and sharp iron flanges
- **`weapon_talwar.png`** — Curved polished Damascus-steel Indian *Talwar* saber with antique gold disc-pommel hilt and knuckle guard
- **`weapon_khanda.png`** — Broad double-edged Indian *Khanda* sword with flared lotus tip, central fuller groove, and gilded basket hilt
- **`weapon_chakram.png`** — Razor-sharp ornate silver-and-violet Indian *Chakram* throwing disc engraved with star-chart runes, flat front view
- **`weapon_vasavi_spear.png`** — Divine golden *Vasavi Shakti* solar spear with diamond-shaped double-barbed blazing blade, sun-collar guard, and bronze butt-spike
- **`weapon_jingu_bang.png`** — Ornate crimson-lacquered *Ruyi Jingu Bang* fighting staff capped with engraved dragon-motif heavy gold bands at both ends
- **`weapon_vajra_gauntlet.png`** — Single heavy gilded bronze *Vajra* knuckle gauntlet inlaid with carved thunderbolt prong spikes

---

## Step 3 — Run the Free Colab T4 Notebook

1. Open [chhaya_3d_generator.ipynb](chhaya_3d_generator.ipynb) in **Google Colab** (`colab.research.google.com`) OR in VS Code using the official **Google Colab** extension.
2. Select **Runtime → Change runtime type → T4 GPU** (free!).
   *(For fastest full PBR textures on larger batches, **Kaggle dual T4** or **Colab L4** works out of the box — the notebook detects VRAM automatically!)*
3. Run cells top to bottom, upload your A-pose hero PNGs and weapon PNGs (or mount Drive).
4. Download `chhaya_3d_models.zip` and extract into `chhaya-yudh/assets/models/`.
5. Inspect every hero & weapon in `http://127.0.0.1:8000/model-showcase.html`.

---

## Step 4 — Auto-Rig Unarmed Heroes Free in Mixamo

For each `*_low.glb` / `*_textured.glb` hero (recommended target: **18k–30k triangles**):
1. Convert/export `.fbx` via Blender (`File → Import → glTF 2.0`, `File → Export → FBX` with `Path Mode: Copy` + `Embed Textures`).
2. Upload to [mixamo.com](https://www.mixamo.com) (free Adobe account), place the 5 markers (`Chin`, `Wrists`, `Elbows`, `Knees`, `Groin`).
3. Download these combat clips (**FBX Binary, 30 fps, Without Skin** for animations; **With Skin** once for the base hero):
   - `Idle` (martial fighting stance)
   - `Walk` / `Strafe`
   - `Light Combo` (`Sword Slash`, `Punch Combo`)
   - `Heavy Slam` (`Overhead Slash` / `Mace Smash`)
   - `Kick` / `Low Sweep`
   - `Block` (`Shield Block` / `Sword Block`)
   - `Hit React` + `Knocked Down` + `Get Up` + `Victory`
4. Pack hero + clips into one `.glb` in Blender (`NLA Editor → Export glTF 2.0 .glb`) and drop into `chhaya-yudh/assets/models/`.
   *(Optional: refine strike weight & center-of-mass in **Cascadeur** free tier — the same tool Nekki built for Shadow Fight 4!)*
5. Once your first rigged hero `.glb` + weapon `.glb` are in `assets/models/`, tell me and I'll wire `GLTFLoader` + `THREE.AnimationMixer` + `RightHand` weapon bone attachment + emissive Shadow Form directly into `src/three-fighter.js`!

