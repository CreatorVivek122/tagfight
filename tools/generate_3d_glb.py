#!/usr/bin/env python3
"""Free open-source Image-to-3D GLB generator using Hugging Face ZeroGPU Spaces
(Tencent/Hunyuan3D-2). Works without Meshy/Tripo credits!

Optional: set HF_TOKEN=<your_free_hf_read_token> for higher ZeroGPU quota.

Usage:
  python3 tools/generate_3d_glb.py assets/fighters/bheem_idle.png bheem_sculpt.glb shape
  python3 tools/generate_3d_glb.py assets/fighters/bheem_idle.png bheem_textured.glb all
"""
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
import uuid

HOST = os.environ.get("HY3D_HOST", "https://tencent-hunyuan3d-2.hf.space")
HF_TOKEN = os.environ.get("HF_TOKEN", "").strip()
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def headers(extra=None):
    h = {"User-Agent": "Mozilla/5.0"}
    if HF_TOKEN:
        h["Authorization"] = f"Bearer {HF_TOKEN}"
    if extra:
        h.update(extra)
    return h


def upload_file(file_path):
    boundary = f"----CYBoundary{uuid.uuid4().hex}"
    filename = os.path.basename(file_path)
    mime = mimetypes.guess_type(filename)[0] or "image/png"
    with open(file_path, "rb") as f:
        content = f.read()
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="files"; filename="{filename}"\r\n'
        f"Content-Type: {mime}\r\n\r\n"
    ).encode() + content + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        f"{HOST}/upload",
        data=body,
        headers=headers({"Content-Type": f"multipart/form-data; boundary={boundary}"}),
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())[0]


def call_sse(endpoint, data, timeout=420):
    req = urllib.request.Request(
        f"{HOST}/call{endpoint}",
        data=json.dumps({"data": data}).encode(),
        headers=headers({"Content-Type": "application/json"}),
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        event_id = json.loads(r.read().decode())["event_id"]

    stream_req = urllib.request.Request(
        f"{HOST}/call{endpoint}/{event_id}",
        headers=headers({"Accept": "text/event-stream"}),
    )
    last_event = None
    with urllib.request.urlopen(stream_req, timeout=timeout) as resp:
        for raw in resp:
            line = raw.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            if line.startswith("event:"):
                last_event = line[6:].strip()
            elif line.startswith("data:"):
                dstr = line[5:].strip()
                if last_event == "complete":
                    return json.loads(dstr)
                if last_event == "error":
                    raise RuntimeError(
                        f"Gradio {endpoint} returned error: {dstr} "
                        "(likely anonymous ZeroGPU quota cooldown — retry later or set a free HF_TOKEN)"
                    )
                if last_event == "heartbeat":
                    continue
    raise RuntimeError(f"Stream closed before completion on {endpoint}")


def extract_url(val):
    if isinstance(val, dict):
        if isinstance(val.get("value"), dict):
            val = val["value"]
        # Use /file=<path> directly (returned .url can include a broken /call/shape prefix)
        if val.get("path"):
            return f"{HOST}/file={val['path']}"
        if val.get("url"):
            return val["url"]
    return None


def main():
    if len(sys.argv) < 3:
        print("Usage: python3 tools/generate_3d_glb.py <input.png> <output.glb> [shape|all] [steps] [octree]")
        sys.exit(2)
    img = sys.argv[1]
    out_name = sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else "shape"
    steps = int(sys.argv[4]) if len(sys.argv) > 4 else 28
    octree = int(sys.argv[5]) if len(sys.argv) > 5 else 256

    print(f"[1/3] Uploading {img}...", flush=True)
    remote = upload_file(img)
    fobj = {
        "path": remote,
        "url": f"{HOST}/file={remote}",
        "orig_name": os.path.basename(img),
        "mime_type": "image/png",
        "is_stream": False,
        "meta": {"_type": "gradio.FileData"},
    }
    ep = "/generation_all" if mode == "all" else "/shape_generation"
    print(f"[2/3] Generating via {ep} (steps={steps}, octree={octree})...", flush=True)
    res = call_sse(ep, [None, fobj, None, None, None, None, steps, 5.0, 42, octree, True, 8000, False])

    url = (extract_url(res[1]) or extract_url(res[0])) if mode == "all" else extract_url(res[0])
    if not url:
        raise RuntimeError(f"Could not locate GLB URL in response: {res}")

    out_path = os.path.join(OUT_DIR, out_name)
    print(f"[3/3] Downloading {out_path}...", flush=True)
    req = urllib.request.Request(url, headers=headers())
    with urllib.request.urlopen(req, timeout=240) as r, open(out_path, "wb") as f:
        while True:
            chunk = r.read(65536)
            if not chunk:
                break
            f.write(chunk)
    print(f"DONE -> {out_path} ({os.path.getsize(out_path) / (1024*1024):.2f} MB)")


if __name__ == "__main__":
    main()

