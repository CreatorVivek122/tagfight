"""Clean chroma-key cutout + green despill + foot-grounded 512x512 sprite normalizer."""
import sys
import os
import math
from PIL import Image
from collections import deque

def sample_bg(px, w, h):
    pts = [
        (4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5),
        (w // 2, 4), (4, h // 2), (w - 5, h // 2), (w // 4, 4)
    ]
    rs, gs, bs = [], [], []
    for x, y in pts:
        r, g, b = px[x, y][:3]
        rs.append(r); gs.append(g); bs.append(b)
    rs.sort(); gs.sort(); bs.sort()
    m = len(rs) // 2
    return (rs[m], gs[m], bs[m])

def remove_green_bg(src_path, dst_path, canvas_w=512, canvas_h=512, foot_y=486, target_h=430, facing_flip=False):
    img = Image.open(src_path).convert('RGBA')
    w, h = img.size
    px = img.load()
    br, bg, bb = sample_bg(px, w, h)

    # Compute green-screen distance matte + despill
    # Detect whether bg is green or magenta/white
    is_green = bg > br + 40 and bg > bb + 40
    is_magenta = br > bg + 40 and bb > bg + 40
    is_white = br > 235 and bg > 235 and bb > 235

    alpha_map = [[255] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if is_green:
                g_ex = g - max(r, b)
                dist = math.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2)
                if g_ex > 52 and dist < 135:
                    a = 0
                elif g_ex > 16 and dist < 175:
                    t1 = max(0.0, min(1.0, (g_ex - 16) / 36.0))
                    a = int(255 * (1.0 - t1))
                else:
                    a = 255
                # Soft despill along semi-transparent edge & greenish fringes
                if a < 255 or (g > max(r, b) + 10 and dist < 210):
                    new_g = min(g, max(r, b))
                    px[x, y] = (r, new_g, b, a)
                else:
                    px[x, y] = (r, g, b, a)
            elif is_magenta:
                m_ex = min(r, b) - g
                if m_ex > 60:
                    a = 0
                elif m_ex > 18:
                    a = int(255 * (1.0 - (m_ex - 18) / 42.0))
                else:
                    a = 255
                px[x, y] = (r, g, b, a)
            elif is_white:
                dist = math.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2)
                if dist < 24:
                    a = 0
                elif dist < 52:
                    a = int(255 * (dist - 24) / 28.0)
                else:
                    a = 255
                px[x, y] = (r, g, b, a)
            alpha_map[y][x] = a

    # Flood-fill keep only exterior transparent vs interior? No, green inside arm loops
    # also needs to be transparent! Just clear tiny isolated opaque speckles (< 120 px).
    visited = bytearray(w * h)
    comps = []
    for y in range(h):
        row = y * w
        for x in range(w):
            if alpha_map[y][x] > 40 and not visited[row + x]:
                q = deque([(x, y)])
                visited[row + x] = 1
                pts = [(x, y)]
                while q:
                    cx, cy = q.popleft()
                    for nx, ny in ((cx-1,cy),(cx+1,cy),(cx,cy-1),(cx,cy+1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            idx = ny * w + nx
                            if not visited[idx] and alpha_map[ny][nx] > 40:
                                visited[idx] = 1
                                q.append((nx, ny))
                                pts.append((nx, ny))
                comps.append(pts)
    if comps:
        biggest = max(len(c) for c in comps)
        min_keep = max(80, int(biggest * 0.008))
        for c in comps:
            if len(c) < min_keep:
                for cx, cy in c:
                    px[cx, cy] = (0, 0, 0, 0)

    # Tight crop to visible pixels
    bbox = img.getbbox()
    if not bbox:
        raise RuntimeError(f"Empty cutout for {src_path}")
    crop = img.crop(bbox)
    if facing_flip:
        crop = crop.transpose(Image.FLIP_LEFT_RIGHT)

    cw, ch = crop.size
    scale = min(target_h / ch, (canvas_w - 36) / cw)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    crop = crop.resize((nw, nh), Image.LANCZOS)

    out = Image.new('RGBA', (canvas_w, canvas_h), (0, 0, 0, 0))
    ox = (canvas_w - nw) // 2
    oy = foot_y - nh
    out.paste(crop, (ox, oy), crop)
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    out.save(dst_path, optimize=True)
    print(f"OK {os.path.basename(dst_path)} bg=({br},{bg},{bb}) crop={cw}x{ch} -> {nw}x{nh} foot={foot_y}")

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: cutout.py <src> <dst> [target_h] [flip]")
        sys.exit(1)
    th = int(sys.argv[3]) if len(sys.argv) > 3 else 430
    fl = (sys.argv[4].lower() == 'flip') if len(sys.argv) > 4 else False
    remove_green_bg(sys.argv[1], sys.argv[2], target_h=th, facing_flip=fl)
