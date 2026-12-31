"""Chhāyā Yuddh — Pure Python Auto-Rigger (Hunyuan3D A-Pose GLB -> Mixamo T-Pose Rigged GLB)

Preserves all embedded 1024x1024 PBR textures, UVs, and materials untouched.
- Strips disconnected flat floor-shadow pancakes (e.g. Bali/Arjun)
- Recenters on real torso/hip center Z & grounds feet at y=0
- Computes smooth vertex normals
- Fits the exact 22-bone mixamorig skeleton (X Bot local rest quaternions!) to each hero's measured anatomy
- Smoothly lifts sculpted A-pose arms up into native Mixamo T-pose via LBS
- Outputs assets/models/<hero>_rigged.glb compatible 1:1 with chhaya_anims.bin!
"""
import json, struct, math
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree

ROOT = Path("/home/cwd/CWD Company Projects/practice_projects/games/chhaya-yudh")
MODELS = ROOT / "assets/models"
XBOT_JSON = Path("/home/cwd/.gemini/antigravity/brain/1044bfe7-4747-40aa-b97d-c9f2296d08af/scratch/xbot_core22.json")

HEROES = ["arjun", "bali", "bheem", "duryodhan", "karna", "sahadev", "wukong"]
# Target visual standing height per hero (in meters, matches engine & X Bot ~1.80m scale)
HERO_TARGET_H = {
    "arjun": 1.94,
    "bali": 2.02,
    "bheem": 2.10,
    "duryodhan": 2.04,
    "karna": 1.96,
    "sahadev": 1.90,
    "wukong": 1.88,
}
# Per-hero anatomical crown-padding ratio (fraction of total GLB height taken by crown/feather above head top)
HERO_CROWN_FRAC = {
    "arjun": 0.12,      # tall kirita + peacock feather
    "bali": 0.08,       # compact crown
    "bheem": 0.07,      # crown + plume
    "duryodhan": 0.11,  # spiked kirita
    "karna": 0.10,      # solar kirita
    "sahadev": 0.09,    # crown
    "wukong": 0.06,     # headband + spiky hair
}

CORE_BONES = [
    "mixamorigHips",
    "mixamorigSpine", "mixamorigSpine1", "mixamorigSpine2",
    "mixamorigNeck", "mixamorigHead",
    "mixamorigLeftShoulder", "mixamorigLeftArm", "mixamorigLeftForeArm", "mixamorigLeftHand",
    "mixamorigRightShoulder", "mixamorigRightArm", "mixamorigRightForeArm", "mixamorigRightHand",
    "mixamorigLeftUpLeg", "mixamorigLeftLeg", "mixamorigLeftFoot", "mixamorigLeftToeBase",
    "mixamorigRightUpLeg", "mixamorigRightLeg", "mixamorigRightFoot", "mixamorigRightToeBase",
]
BONE_IDX = {n: i for i, n in enumerate(CORE_BONES)}


def quat_to_mat(q):
    x, y, z, w = q
    n = math.sqrt(x*x + y*y + z*z + w*w)
    if n < 1e-8:
        return np.eye(3, dtype=np.float64)
    x, y, z, w = x/n, y/n, z/n, w/n
    return np.array([
        [1 - 2*(y*y + z*z), 2*(x*y - z*w),     2*(x*z + y*w)],
        [2*(x*y + z*w),     1 - 2*(x*x + z*z), 2*(y*z - x*w)],
        [2*(x*z - y*w),     2*(y*z + x*w),     1 - 2*(x*x + y*y)],
    ], dtype=np.float64)


def mat_from_two_vecs(a, b):
    a = a / (np.linalg.norm(a) + 1e-12)
    b = b / (np.linalg.norm(b) + 1e-12)
    v = np.cross(a, b)
    c = float(np.dot(a, b))
    if c < -0.9999:
        axis = np.cross(a, np.array([0.0, 0.0, 1.0]))
        if np.linalg.norm(axis) < 1e-4:
            axis = np.cross(a, np.array([0.0, 1.0, 0.0]))
        axis /= np.linalg.norm(axis)
        return quat_to_mat([axis[0], axis[1], axis[2], 0.0])
    s = math.sqrt((1.0 + c) * 2.0)
    invs = 1.0 / s
    return quat_to_mat([v[0]*invs, v[1]*invs, v[2]*invs, s*0.5])


def load_glb(path):
    data = path.read_bytes()
    magic, ver, length = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67, f"Not GLB: {path}"
    jlen, jtype = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20:20+jlen].decode("utf-8"))
    blen, btype = struct.unpack_from("<II", data, 20+jlen)
    bin_data = bytearray(data[28+jlen:28+jlen+blen])
    return gltf, bin_data


def get_accessor_array(gltf, bin_data, idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    cnt = acc["count"]
    ctype = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[acc["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[acc["type"]]
    arr = np.frombuffer(bin_data, dtype=ctype, count=cnt * ncomp, offset=off).copy()
    return arr.reshape(cnt, ncomp) if ncomp > 1 else arr


def append_bytes(bin_data, raw_bytes):
    while len(bin_data) % 4 != 0:
        bin_data.append(0)
    off = len(bin_data)
    bin_data.extend(raw_bytes)
    while len(bin_data) % 4 != 0:
        bin_data.append(0)
    return off, len(raw_bytes)


def compute_vertex_normals(pts, tris):
    v0, v1, v2 = pts[tris[:, 0]], pts[tris[:, 1]], pts[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    nrm = np.zeros_like(pts, dtype=np.float64)
    np.add.at(nrm, tris[:, 0], fn)
    np.add.at(nrm, tris[:, 1], fn)
    np.add.at(nrm, tris[:, 2], fn)
    # Weld normals across duplicate UV-seam vertices for buttery smooth PBR shading!
    keys = np.round(pts * 2000).astype(np.int64)
    _, inv = np.unique(keys, axis=0, return_inverse=True)
    welded = np.zeros((inv.max() + 1, 3), dtype=np.float64)
    np.add.at(welded, inv, nrm)
    nrm = welded[inv]
    lens = np.linalg.norm(nrm, axis=1, keepdims=True)
    nrm = np.where(lens > 1e-8, nrm / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0]))
    return nrm.astype(np.float32)


def strip_floor_shadow_tris(pts, tris, uvs, tex_arr):
    """Remove ultra-flat cast-shadow sheet triangles resting on the studio floor (using geometry + studio-gray texture)."""
    lo_y = pts[:, 1].min()
    hi_y = pts[:, 1].max()
    H = hi_y - lo_y
    v0, v1, v2 = pts[tris[:, 0]], pts[tris[:, 1]], pts[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    flen = np.linalg.norm(fn, axis=1) + 1e-12
    ny = np.abs(fn[:, 1] / flen)
    tri_max_y = np.maximum(np.maximum(v0[:, 1], v1[:, 1]), v2[:, 1])
    tri_cx = (v0[:, 0] + v1[:, 0] + v2[:, 0]) / 3.0
    tri_cz = (v0[:, 2] + v1[:, 2] + v2[:, 2]) / 3.0
    torso = pts[(pts[:, 1] > lo_y + 0.50 * H) & (pts[:, 1] < lo_y + 0.72 * H)]
    body_z = float(np.median(torso[:, 2]))

    # Sample mean texture RGB at triangle UV centroid (studio shadows are neutral light-gray/white!)
    is_white_tex = np.zeros(len(tris), dtype=bool)
    if uvs is not None and tex_arr is not None:
        th, tw = tex_arr.shape[:2]
        uv_c = (uvs[tris[:, 0]] + uvs[tris[:, 1]] + uvs[tris[:, 2]]) / 3.0
        px = np.clip((uv_c[:, 0] % 1.0) * (tw - 1), 0, tw - 1).astype(np.int32)
        py = np.clip((uv_c[:, 1] % 1.0) * (th - 1), 0, th - 1).astype(np.int32)
        rgb = tex_arr[py, px, :3].astype(np.float32)
        sat = rgb.max(axis=1) - rgb.min(axis=1)
        lum = rgb.mean(axis=1)
        is_white_tex = (sat < 18) & (lum > 185)

    is_shadow = (
        (tri_max_y < lo_y + 0.055 * H)
        & (ny > 0.65)
        & ((np.abs(tri_cz - body_z) > 0.125 * H) | (np.abs(tri_cx) > 0.195 * H) | is_white_tex)
    )
    # Also catch any thin bottom-floor white/gray sheet anywhere in bottom 6% H regardless of X/Z
    is_shadow |= (tri_max_y < lo_y + 0.06 * H) & is_white_tex & (ny > 0.45)
    # Catch residual isolated floor sliver far outside real ankle box
    is_shadow |= (tri_max_y < lo_y + 0.032 * H) & ((np.abs(tri_cz - body_z) > 0.165 * H) | (np.abs(tri_cx) > 0.22 * H))
    removed = int(is_shadow.sum())
    return tris[~is_shadow], removed


def extract_base_color_array(gltf, bin_data):
    try:
        from PIL import Image
        import io
        mat = gltf["materials"][0]
        tex_idx = mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]
        img_idx = gltf["textures"][tex_idx]["source"]
        bv_idx = gltf["images"][img_idx]["bufferView"]
        bv = gltf["bufferViews"][bv_idx]
        off = bv.get("byteOffset", 0)
        blen = bv["byteLength"]
        raw = bytes(bin_data[off:off + blen])
        return np.array(Image.open(io.BytesIO(raw)).convert("RGB"))
    except Exception:
        return None


def point_to_seg_dist(pts, a, b):
    ab = b - a
    ab2 = float(np.dot(ab, ab))
    if ab2 < 1e-10:
        return np.linalg.norm(pts - a, axis=1), np.zeros(len(pts))
    t = np.clip(((pts - a) @ ab) / ab2, 0.0, 1.0)
    proj = a + t[:, None] * ab
    return np.linalg.norm(pts - proj, axis=1), t


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0 + 1e-12), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def rig_hero(hero_id, xbot):
    src_path = MODELS / f"{hero_id}_textured.glb"
    out_path = MODELS / f"{hero_id}_rigged.glb"
    gltf, bin_data = load_glb(src_path)

    prim = gltf["meshes"][0]["primitives"][0]
    pos_acc_idx = prim["attributes"]["POSITION"]
    pts = get_accessor_array(gltf, bin_data, pos_acc_idx).astype(np.float64)
    tris = get_accessor_array(gltf, bin_data, prim["indices"]).reshape(-1, 3).astype(np.int32)

    # 1. Strip flat studio floor-shadow triangles cleanly (geometry + studio gray/white UV check)
    uvs = get_accessor_array(gltf, bin_data, prim["attributes"]["TEXCOORD_0"]).astype(np.float64) if "TEXCOORD_0" in prim["attributes"] else None
    tex_arr = extract_base_color_array(gltf, bin_data)
    tris_clean, removed = strip_floor_shadow_tris(pts, tris, uvs, tex_arr)
    used_mask = np.zeros(len(pts), dtype=bool)
    used_mask[tris_clean.ravel()] = True
    # Also snap/collapse shadow verts out of bbox calculation
    active_pts = pts[used_mask]

    lo_y = float(active_pts[:, 1].min())
    hi_y = float(active_pts[:, 1].max())
    raw_h = hi_y - lo_y

    # Measure body center X/Z from torso band (never skewed by tail or shadows!)
    torso_pts = active_pts[(active_pts[:, 1] > lo_y + 0.50 * raw_h) & (active_pts[:, 1] < lo_y + 0.72 * raw_h)]
    cx = float(np.median(torso_pts[:, 0]))
    cz = float(np.median(torso_pts[:, 2]))

    # Normalize mesh so feet rest at y=0, body center at x=0, z=0, height = HERO_TARGET_H
    target_h = HERO_TARGET_H[hero_id]
    scale = target_h / raw_h
    pts_norm = np.empty_like(pts)
    pts_norm[:, 0] = (pts[:, 0] - cx) * scale
    pts_norm[:, 1] = (pts[:, 1] - lo_y) * scale
    pts_norm[:, 2] = (pts[:, 2] - cz) * scale
    ap = pts_norm[used_mask]

    # Effective anatomical head-top height (subtract crown/feather overhang so joints stay human!)
    crown_frac = HERO_CROWN_FRAC[hero_id]
    anat_h = target_h * (1.0 - crown_frac * 0.70)

    def band(f0, f1):
        return ap[(ap[:, 1] >= f0 * target_h) & (ap[:, 1] <= f1 * target_h)]

    # 2. Measure hero-specific anatomical landmarks in normalized meters
    # Hips, Waist, Chest, Neck, Head
    hip_y = 0.495 * anat_h
    spine_y = 0.565 * anat_h
    spine1_y = 0.630 * anat_h
    spine2_y = 0.695 * anat_h
    shoulder_y = 0.775 * anat_h
    neck_y = 0.825 * anat_h
    head_y = 0.880 * anat_h

    # Measure real torso Z per vertical slice (keeps spine centered inside curved heroic chest!)
    def slice_z(y_val, half=0.04):
        s = ap[(np.abs(ap[:, 1] - y_val) < half) & (np.abs(ap[:, 0]) < 0.18)]
        return float(np.median(s[:, 2])) if len(s) > 20 else 0.0

    # Measure torso inner radius at chest/waist (excluding arms!) by inspecting x spread of the central cluster
    def torso_half_width(y_val):
        s = ap[(np.abs(ap[:, 1] - y_val) < 0.03)]
        if len(s) < 30:
            return 0.16
        # Find inner gap between torso and hanging arm via histogram on |x|
        ax = np.abs(s[:, 0])
        hist, edges = np.histogram(ax, bins=24, range=(0.0, ax.max() + 1e-4))
        # Search for first dip between 0.14m and 0.34m (armpit gap!)
        best_x = 0.19
        min_c = 1e9
        for i in range(len(hist)):
            mid = 0.5 * (edges[i] + edges[i + 1])
            if 0.15 <= mid <= 0.32 and hist[i] < min_c:
                min_c = hist[i]
                best_x = mid
        return float(np.clip(best_x, 0.16, 0.28))

    tw_chest = torso_half_width(0.70 * anat_h)
    tw_waist = torso_half_width(0.57 * anat_h)
    # Shoulder joint sits inside the deltoid center (not outer pauldron tip)
    sh_x = max(0.140, min(0.215, tw_chest * 0.85))
    if hero_id == "bheem":
        sh_x = max(sh_x, 0.205)
    elif hero_id in ("duryodhan", "bali", "wukong"):
        sh_x = max(sh_x, 0.175)

    # Measure ACTUAL Left (+X) & Right (-X) arm tip / elbow / wrist from outer arm vertices!
    arm_band = ap[(ap[:, 1] > 0.36 * target_h) & (ap[:, 1] < 0.72 * target_h)]
    lh_pts = arm_band[arm_band[:, 0] > np.percentile(arm_band[:, 0], 98.2)]
    rh_pts = arm_band[arm_band[:, 0] < np.percentile(arm_band[:, 0], 1.8)]
    l_hand_raw = lh_pts.mean(axis=0)
    r_hand_raw = rh_pts.mean(axis=0)
    # Shift hand center inward from fingertips to palm/wrist joint; place elbow at anatomical 0.49!
    l_sh = np.array([sh_x, shoulder_y, slice_z(shoulder_y)])
    r_sh = np.array([-sh_x, shoulder_y, slice_z(shoulder_y)])
    l_arm_vec = l_hand_raw - l_sh
    r_arm_vec = r_hand_raw - r_sh
    l_hand = l_sh + l_arm_vec * 0.85
    r_hand = r_sh + r_arm_vec * 0.85
    l_elbow = l_sh + l_arm_vec * 0.43  # ~0.43/0.85 = 0.505 of shoulder->wrist (matches X Bot 27.8:28.3!)
    r_elbow = r_sh + r_arm_vec * 0.43

    # Measure leg X spacing from shin/calf band
    shin_band = ap[(ap[:, 1] > 0.14 * target_h) & (ap[:, 1] < 0.26 * target_h)]
    l_shin = shin_band[shin_band[:, 0] > 0.02]
    r_shin = shin_band[shin_band[:, 0] < -0.02]
    leg_x = 0.5 * (
        (float(np.median(l_shin[:, 0])) if len(l_shin) > 10 else 0.11)
        + abs(float(np.median(r_shin[:, 0])) if len(r_shin) > 10 else 0.11)
    )
    leg_x = float(np.clip(leg_x, 0.095, 0.165))
    hip_z = slice_z(hip_y)
    ankle_z = slice_z(0.08 * target_h)
    foot_pts = ap[ap[:, 1] < 0.05 * target_h]
    toe_z = float(np.percentile(foot_pts[:, 2], 82)) if len(foot_pts) > 10 else 0.11

    knee_y = 0.265 * anat_h
    ankle_y = 0.055 * anat_h
    up_leg_y = 0.460 * anat_h

    # A-pose joint world positions (used ONLY for computing exact skin weights in the hero's sculpted pose!)
    apose_j = {
        "mixamorigHips":          np.array([0.0, hip_y, hip_z]),
        "mixamorigSpine":         np.array([0.0, spine_y, slice_z(spine_y)]),
        "mixamorigSpine1":        np.array([0.0, spine1_y, slice_z(spine1_y)]),
        "mixamorigSpine2":        np.array([0.0, spine2_y, slice_z(spine2_y)]),
        "mixamorigNeck":          np.array([0.0, neck_y, slice_z(neck_y)]),
        "mixamorigHead":          np.array([0.0, head_y, slice_z(head_y)]),
        "mixamorigLeftShoulder":  np.array([sh_x * 0.34, shoulder_y + 0.015, slice_z(shoulder_y)]),
        "mixamorigLeftArm":       l_sh,
        "mixamorigLeftForeArm":   l_elbow,
        "mixamorigLeftHand":      l_hand,
        "mixamorigRightShoulder": np.array([-sh_x * 0.34, shoulder_y + 0.015, slice_z(shoulder_y)]),
        "mixamorigRightArm":      r_sh,
        "mixamorigRightForeArm":  r_elbow,
        "mixamorigRightHand":     r_hand,
        "mixamorigLeftUpLeg":     np.array([leg_x * 0.92, up_leg_y, hip_z]),
        "mixamorigLeftLeg":       np.array([leg_x, knee_y, 0.5 * (hip_z + ankle_z) + 0.01]),
        "mixamorigLeftFoot":      np.array([leg_x, ankle_y, ankle_z]),
        "mixamorigLeftToeBase":   np.array([leg_x, 0.008, max(ankle_z + 0.11, toe_z)]),
        "mixamorigRightUpLeg":    np.array([-leg_x * 0.92, up_leg_y, hip_z]),
        "mixamorigRightLeg":      np.array([-leg_x, knee_y, 0.5 * (hip_z + ankle_z) + 0.01]),
        "mixamorigRightFoot":     np.array([-leg_x, ankle_y, ankle_z]),
        "mixamorigRightToeBase":  np.array([-leg_x, 0.008, max(ankle_z + 0.11, toe_z)]),
    }

    # 3. Compute anatomically-masked smooth LBS skin weights in hero's native A-pose!
    N = len(pts_norm)
    W = np.zeros((N, len(CORE_BONES)), dtype=np.float64)
    x = pts_norm[:, 0]
    y = pts_norm[:, 1]
    z = pts_norm[:, 2]

    # Classify arm side vertices vs torso/head/leg vertices!
    # Measure outer hip/dhoti width so arms NEVER grab hip cloth and hanging hands/fingers ALWAYS stay 100% arm!
    hip_band = ap[(ap[:, 1] > 0.40 * target_h) & (ap[:, 1] < 0.56 * target_h)]
    # In A-pose, hands sit beyond the armpit gap; find torso/hip half-width via inner |x| valley at each height
    def outer_torso_x(y_val, fallback):
        s = ap[np.abs(ap[:, 1] - y_val) < 0.045]
        if len(s) < 30:
            return fallback
        ax = np.abs(s[:, 0])
        hist, edges = np.histogram(ax, bins=32, range=(0.0, ax.max() + 1e-4))
        best_x, min_c = fallback, 1e9
        for i in range(len(hist)):
            mid = 0.5 * (edges[i] + edges[i + 1])
            if 0.15 <= mid <= 0.36 and hist[i] < min_c:
                min_c = hist[i]
                best_x = mid
        return float(best_x)

    tw_hip = outer_torso_x(0.46 * anat_h, tw_waist + 0.04)
    dl_up, _ = point_to_seg_dist(pts_norm, l_sh, l_elbow)
    dl_lo, _ = point_to_seg_dist(pts_norm, l_elbow, l_hand)
    dl_arm = np.minimum(dl_up, dl_lo)
    dr_up, _ = point_to_seg_dist(pts_norm, r_sh, r_elbow)
    dr_lo, _ = point_to_seg_dist(pts_norm, r_elbow, r_hand)
    dr_arm = np.minimum(dr_up, dr_lo)

    # Piecewise torso-vs-arm dividing wall X(y) that passes right through the armpit/hip-hand gap!
    # Above shoulder_y + 0.10 -> never arm (keeps head/crown/high plumes untouched)
    wall_ys = np.array([0.22 * target_h, 0.44 * anat_h, 0.57 * anat_h, 0.70 * anat_h, shoulder_y + 0.06])
    wall_xs = np.array([tw_hip + 0.04,   tw_hip + 0.02, tw_waist + 0.015, tw_chest + 0.01, sh_x + 0.01])
    torso_wall_x = np.interp(y, wall_ys, wall_xs)

    # Pure side-corridor arm rule (captures FULL arm thickness, bracers, hands, AND fingertips with zero strands!)
    in_arm_y = (y > 0.22 * target_h) & (y < shoulder_y + 0.11)
    l_arm_mask = smoothstep(torso_wall_x - 0.028, torso_wall_x + 0.022, x) * in_arm_y.astype(np.float64)
    r_arm_mask = smoothstep(torso_wall_x - 0.028, torso_wall_x + 0.022, -x) * in_arm_y.astype(np.float64)
    # Also catch outer deltoid shoulder armor cap slightly above shoulder_y
    l_cap = smoothstep(sh_x - 0.03, sh_x + 0.03, x) * (y >= shoulder_y + 0.03) * (y < shoulder_y + 0.13)
    r_cap = smoothstep(sh_x - 0.03, sh_x + 0.03, -x) * (y >= shoulder_y + 0.03) * (y < shoulder_y + 0.13)
    l_arm_mask = np.maximum(l_arm_mask, l_cap * 0.9)
    r_arm_mask = np.maximum(r_arm_mask, r_cap * 0.9)
    # Enforce binary purity beyond wall + 0.025 (ZERO hip/torso pull on forearms, cuffs, or fingers!)
    l_arm_mask = np.where((x > torso_wall_x + 0.025) & in_arm_y, 1.0, l_arm_mask)
    r_arm_mask = np.where((-x > torso_wall_x + 0.025) & in_arm_y, 1.0, r_arm_mask)
    # Safety: exclude anything far from arm axis near torso lower hip flare (only real hand/wrist lives out there)
    l_arm_mask = np.where((dl_arm > 0.34) & (y < 0.45 * target_h), 0.0, l_arm_mask)
    r_arm_mask = np.where((dr_arm > 0.34) & (y < 0.45 * target_h), 0.0, r_arm_mask)

    # Distribute arm weight along UpperArm -> ForeArm -> Hand with CRISP elbow hinge (prevents rubber-noodle bend!)
    near_elbow = np.zeros(N, dtype=bool)
    for side, sh_pt, el_pt, ha_pt, mask, prefix in [
        ("L", l_sh, l_elbow, l_hand, l_arm_mask, "mixamorigLeft"),
        ("R", r_sh, r_elbow, r_hand, r_arm_mask, "mixamorigRight"),
    ]:
        arm_dir = ha_pt - sh_pt
        arm_len = float(np.linalg.norm(arm_dir))
        el_s = float(np.dot(el_pt - sh_pt, arm_dir)) / (arm_len * arm_len + 1e-12)
        s = np.clip(((pts_norm - sh_pt) @ arm_dir) / (arm_len * arm_len + 1e-12), 0.0, 1.35)
        w_hand = smoothstep(0.90, 0.99, s)
        w_fore = smoothstep(el_s - 0.032, el_s + 0.032, s) * (1.0 - w_hand)
        w_up   = np.clip(1.0 - w_fore - w_hand, 0.0, 1.0)
        # Keep deltoid root blended modestly into Shoulder clavicle
        w_clav = smoothstep(0.10, 0.0, s) * 0.18
        w_up *= (1.0 - w_clav)
        W[:, BONE_IDX[f"{prefix}Shoulder"]] += mask * w_clav
        W[:, BONE_IDX[f"{prefix}Arm"]]      += mask * w_up
        W[:, BONE_IDX[f"{prefix}ForeArm"]]  += mask * w_fore
        W[:, BONE_IDX[f"{prefix}Hand"]]     += mask * w_hand
        near_elbow |= (mask > 0.5) & (np.abs(s - el_s) < 0.13)

    # Remaining non-arm weight belongs to Body (Head / Neck / Spine chain / Hips / Legs)
    body_mask = np.clip(1.0 - l_arm_mask - r_arm_mask, 0.0, 1.0)

    # Head & Crown (strictly rigid above chin/neck line so crowns & peacock feathers NEVER deform!)
    head_w = smoothstep(neck_y - 0.025, head_y - 0.015, y)
    neck_w = smoothstep(shoulder_y - 0.01, neck_y, y) * (1.0 - head_w)

    # Legs (below hip line; Bali/Wukong tail behind pelvis binds cleanly to Hips!)
    is_tail = smoothstep(hip_z - 0.11, hip_z - 0.18, z) * (np.abs(x) < 0.075) * (y < up_leg_y + 0.02)
    leg_region = smoothstep(up_leg_y + 0.055, up_leg_y - 0.035, y) * (1.0 - is_tail)
    # Soft left/right split (dhoti warriors like Arjun/Sahadev/Duryodhan blend softly at x=0!)
    blend_w = 0.055 if hero_id in ("arjun", "sahadev", "duryodhan", "karna") else 0.025
    l_side = smoothstep(-blend_w, blend_w, x)
    r_side = 1.0 - l_side

    for s_mask, prefix in [(l_side, "mixamorigLeft"), (r_side, "mixamorigRight")]:
        w_toe  = smoothstep(0.065, 0.022, y) * smoothstep(ankle_z + 0.02, ankle_z + 0.09, z)
        w_foot = smoothstep(ankle_y + 0.055, ankle_y - 0.015, y) * (1.0 - w_toe)
        w_shin = smoothstep(knee_y + 0.065, knee_y - 0.065, y) * (1.0 - w_foot - w_toe)
        w_thgh = np.clip(1.0 - w_shin - w_foot - w_toe, 0.0, 1.0)
        lm = body_mask * leg_region * s_mask
        W[:, BONE_IDX[f"{prefix}UpLeg"]]   += lm * w_thgh
        W[:, BONE_IDX[f"{prefix}Leg"]]     += lm * w_shin
        W[:, BONE_IDX[f"{prefix}Foot"]]    += lm * w_foot
        W[:, BONE_IDX[f"{prefix}ToeBase"]] += lm * w_toe

    # Torso spine chain (remainder between leg_region and neck/head, plus tail!)
    torso_w = np.clip(1.0 - head_w - neck_w - leg_region, 0.0, 1.0)
    # Smoothly partition torso across Hips -> Spine -> Spine1 -> Spine2
    sp_centers = [hip_y, spine_y, spine1_y, spine2_y]
    sp_names = ["mixamorigHips", "mixamorigSpine", "mixamorigSpine1", "mixamorigSpine2"]
    sp_scores = np.stack([np.exp(-((y - cy) / 0.115) ** 2) for cy in sp_centers], axis=1)
    sp_scores /= np.maximum(sp_scores.sum(axis=1, keepdims=True), 1e-12)
    tm = body_mask * torso_w
    for k, bn in enumerate(sp_names):
        W[:, BONE_IDX[bn]] += tm * sp_scores[:, k]

    W[:, BONE_IDX["mixamorigNeck"]] += body_mask * neck_w
    W[:, BONE_IDX["mixamorigHead"]] += body_mask * head_w

    # Guarantee tail vertices follow Hips naturally
    if hero_id in ("bali", "wukong"):
        W[:, BONE_IDX["mixamorigHips"]] += body_mask * is_tail * (y < up_leg_y + 0.03)

    # Distance-bounded, region-masked KNN smoothing (NEVER bleeds weights across arm<->hip or leg<->tail!)
    region_id = np.zeros(N, dtype=np.int8)
    region_id[l_arm_mask > 0.5] = 1
    region_id[r_arm_mask > 0.5] = 2
    region_id[is_tail > 0.5] = 3
    tree = cKDTree(pts_norm)
    dists, nn_idx = tree.query(pts_norm, k=6)
    same_reg = (region_id[nn_idx] == region_id[:, None]) & (dists < 0.055)
    w_nbr = same_reg.astype(np.float64)
    w_nbr_sum = np.maximum(w_nbr.sum(axis=1, keepdims=True), 1.0)
    W_smooth = (W[nn_idx] * w_nbr[:, :, None]).sum(axis=1) / w_nbr_sum
    # Preserve crisp hinge joints: never blur head/crown OR elbow bend crease!
    rigid_mask = (y > neck_y + 0.04) | near_elbow
    W = np.where(rigid_mask[:, None], W, W * 0.65 + W_smooth * 0.35)

    # Keep top 4 influences per vertex & normalize strictly to sum == 1.0
    top4_idx = np.argpartition(-W, 4, axis=1)[:, :4]
    top4_w = np.take_along_axis(W, top4_idx, axis=1)
    order = np.argsort(-top4_w, axis=1)
    top4_idx = np.take_along_axis(top4_idx, order, axis=1)
    top4_w = np.take_along_axis(top4_w, order, axis=1)
    w_sum = top4_w.sum(axis=1, keepdims=True)
    # Fallback any zero-weight vertex to Hips
    zero_rows = (w_sum[:, 0] < 1e-6)
    if zero_rows.any():
        top4_idx[zero_rows] = [0, 0, 0, 0]
        top4_w[zero_rows] = [1.0, 0.0, 0.0, 0.0]
        w_sum = top4_w.sum(axis=1, keepdims=True)
    top4_w = (top4_w / w_sum).astype(np.float32)
    top4_idx = top4_idx.astype(np.uint16)

    # 4. Build hero T-pose skeleton using X Bot's EXACT local rest quaternions!
    #    Bone lengths match the hero's real sculpted limb lengths so proportions look authentic!
    l_arm_len = float(np.linalg.norm(l_elbow - l_sh))
    l_fore_len = float(np.linalg.norm(l_hand - l_elbow))
    r_arm_len = float(np.linalg.norm(r_elbow - r_sh))
    r_fore_len = float(np.linalg.norm(r_hand - r_elbow))

    # T-pose world positions (arms stretched straight along +X / -X!)
    tpose_pos = dict(apose_j)
    tpose_pos["mixamorigLeftForeArm"]  = l_sh + np.array([l_arm_len, 0.0, 0.0])
    tpose_pos["mixamorigLeftHand"]     = l_sh + np.array([l_arm_len + l_fore_len, 0.0, 0.0])
    tpose_pos["mixamorigRightForeArm"] = r_sh + np.array([-r_arm_len, 0.0, 0.0])
    tpose_pos["mixamorigRightHand"]    = r_sh + np.array([-(r_arm_len + r_fore_len), 0.0, 0.0])

    # Compute exact localPos & worldMat using X Bot's exact worldQuat/localQuat
    bone_world_R = {}
    bone_world_M = {}
    bone_local_pos = {}
    bone_local_quat = {}
    for bn in CORE_BONES:
        info = xbot[bn]
        parent = info["parent"]
        lq = info["localQuat"]
        bone_local_quat[bn] = lq
        if parent is None:
            bone_world_R[bn] = quat_to_mat(lq)
            lp = tpose_pos[bn]
        else:
            bone_world_R[bn] = bone_world_R[parent] @ quat_to_mat(lq)
            dp_world = tpose_pos[bn] - tpose_pos[parent]
            lp = bone_world_R[parent].T @ dp_world
        bone_local_pos[bn] = lp
        M = np.eye(4, dtype=np.float64)
        M[:3, :3] = bone_world_R[bn]
        M[:3, 3] = tpose_pos[bn]
        bone_world_M[bn] = M

    # 5. Transform sculpted A-pose arm vertices UP into exact horizontal T-pose via LBS!
    #    (Only arm bones rotate; torso/head/legs stay 100% untouched & undistorted!)
    R_lift_L = mat_from_two_vecs(l_hand - l_sh, np.array([1.0, 0.0, 0.0]))
    R_lift_R = mat_from_two_vecs(r_hand - r_sh, np.array([-1.0, 0.0, 0.0]))

    def make_rigid_mat(R, pivot):
        M = np.eye(4, dtype=np.float64)
        M[:3, :3] = R
        M[:3, 3] = pivot - R @ pivot
        return M

    skin_xform = [np.eye(4, dtype=np.float64) for _ in CORE_BONES]
    for bn in ("mixamorigLeftArm", "mixamorigLeftForeArm", "mixamorigLeftHand"):
        skin_xform[BONE_IDX[bn]] = make_rigid_mat(R_lift_L, l_sh)
    for bn in ("mixamorigRightArm", "mixamorigRightForeArm", "mixamorigRightHand"):
        skin_xform[BONE_IDX[bn]] = make_rigid_mat(R_lift_R, r_sh)
    # Shoulder clavicle carries subtle lift (~25%) to keep deltoid seam smooth
    # Half-angle blend is handled naturally by LBS weight sum!
    skin_arr = np.stack(skin_xform, axis=0)  # (22, 4, 4)

    pts_h = np.concatenate([pts_norm, np.ones((N, 1), dtype=np.float64)], axis=1)
    pts_tpose = np.zeros((N, 3), dtype=np.float64)
    for slot in range(4):
        idx_s = top4_idx[:, slot]
        w_s = top4_w[:, slot:slot+1]
        M_s = skin_arr[idx_s]  # (N, 4, 4)
        transformed = np.einsum("nij,nj->ni", M_s[:, :3, :], pts_h)
        pts_tpose += w_s * transformed

    # Compute smooth vertex normals directly on T-pose mesh (and keep clean index buffer)
    normals_tpose = compute_vertex_normals(pts_tpose, tris_clean)
    pts_f32 = pts_tpose.astype(np.float32)

    # 6. Build inverseBindMatrices (column-major float32 for glTF 2.0!)
    ibm_list = []
    for bn in CORE_BONES:
        inv_m = np.linalg.inv(bone_world_M[bn])
        ibm_list.append(inv_m.T.astype(np.float32))  # transpose -> column-major!
    ibm_arr = np.stack(ibm_list, axis=0)

    # 7. Patch GLB JSON + BIN buffers (append new buffers so ALL textures/UVs/materials stay 100% intact!)
    def add_accessor(arr_bytes, component_type, count, acc_type, target=None, mn=None, mx=None):
        off, blen = append_bytes(bin_data, arr_bytes)
        bv_idx = len(gltf["bufferViews"])
        bv = {"buffer": 0, "byteOffset": off, "byteLength": blen}
        if target is not None:
            bv["target"] = target
        gltf["bufferViews"].append(bv)
        acc = {"bufferView": bv_idx, "componentType": component_type, "count": count, "type": acc_type}
        if mn is not None:
            acc["min"] = mn
        if mx is not None:
            acc["max"] = mx
        acc_idx = len(gltf["accessors"])
        gltf["accessors"].append(acc)
        return acc_idx

    pos_new = add_accessor(
        pts_f32.tobytes(), 5126, N, "VEC3", target=34962,
        mn=pts_f32.min(axis=0).tolist(), mx=pts_f32.max(axis=0).tolist(),
    )
    nrm_new = add_accessor(normals_tpose.tobytes(), 5126, N, "VEC3", target=34962)
    jnt_new = add_accessor(top4_idx.tobytes(), 5123, N, "VEC4", target=34962)
    wgt_new = add_accessor(top4_w.tobytes(), 5126, N, "VEC4", target=34962)
    idx_u32 = tris_clean.astype(np.uint32).ravel()
    idx_new = add_accessor(idx_u32.tobytes(), 5125, len(idx_u32), "SCALAR", target=34963)
    ibm_new = add_accessor(ibm_arr.tobytes(), 5126, len(CORE_BONES), "MAT4")

    prim["attributes"]["POSITION"] = pos_new
    prim["attributes"]["NORMAL"] = nrm_new
    prim["attributes"]["JOINTS_0"] = jnt_new
    prim["attributes"]["WEIGHTS_0"] = wgt_new
    prim["indices"] = idx_new

    # Create fresh clean glTF node tree: Root -> [meshNode (skin:0), mixamorigHips -> ...children]
    nodes = []
    joint_node_indices = []
    for i, bn in enumerate(CORE_BONES):
        info = xbot[bn]
        node = {
            "name": bn,
            "translation": [round(float(v), 5) for v in bone_local_pos[bn]],
            "rotation": [round(float(v), 6) for v in info["localQuat"]],
            "children": [],
        }
        nodes.append(node)
        joint_node_indices.append(i)
    for i, bn in enumerate(CORE_BONES):
        p = xbot[bn]["parent"]
        if p is not None:
            nodes[BONE_IDX[p]]["children"].append(i)
    for node in nodes:
        if not node["children"]:
            del node["children"]

    mesh_node_idx = len(nodes)
    nodes.append({
        "name": f"{hero_id}_mesh",
        "mesh": 0,
        "skin": 0,
    })

    gltf["nodes"] = nodes
    gltf["skins"] = [{
        "name": f"{hero_id}_skeleton",
        "inverseBindMatrices": ibm_new,
        "skeleton": 0,
        "joints": joint_node_indices,
    }]
    gltf["scenes"] = [{
        "name": "Scene",
        "nodes": [mesh_node_idx, 0],
    }]
    gltf["scene"] = 0
    gltf["buffers"][0]["byteLength"] = len(bin_data)

    # Encode GLB cleanly
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    while len(bin_data) % 4 != 0:
        bin_data.append(0)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_data), 0x004E4942))
        f.write(bin_data)

    arm_deg_l = math.degrees(math.atan2(l_hand[1] - l_sh[1], l_hand[0] - l_sh[0]))
    print(f"[RIG OK] {out_path.name:20s} {out_path.stat().st_size/1024**2:.2f}MB | h={target_h:.2f}m | shX={sh_x:.3f} | armDeg={arm_deg_l:+.1f} | shadowTrisCut={removed} | hipY={hip_y:.3f}")


def main():
    xbot = json.loads(XBOT_JSON.read_text(encoding="utf-8"))
    for h in HEROES:
        rig_hero(h, xbot)
    print("\nAll 7 heroes rigged to shared mixamorig 22-bone skeleton!")


if __name__ == "__main__":
    main()
