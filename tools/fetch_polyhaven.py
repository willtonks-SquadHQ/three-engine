#!/usr/bin/env python3
"""Download a Poly Haven asset (CC0) at 1k through their public API into 07-three-engine/assets/, with its source.json.

    python3 -I 07-three-engine/tools/fetch_polyhaven.py model   <slug> <name>   -> assets/models/<name>/<slug>_1k.glb
    python3 -I 07-three-engine/tools/fetch_polyhaven.py texture <slug> <name>   -> assets/textures/<name>/{diff,nor_gl,arm|rough}_1k.jpg
    python3 -I 07-three-engine/tools/fetch_polyhaven.py hdri    <slug> <name>   -> assets/hdri/<name>/<slug>_1k.hdr

Uses api.polyhaven.com (free for any use; their terms ask for a User-Agent naming the tool, which this sends).
Models arrive as .gltf plus files and are joined into one .glb with gltf_to_glb.py. One request at a time with a
short pause. Standard library only (downloads go through curl).
"""
import json
import subprocess
import sys
import tempfile
import time
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "three-library-asset-fetch/1.0 (07-three-engine, standard-library Python)"


def get(url):
    """Fetch with curl (this Mac's Python has no certificate bundle)."""
    time.sleep(0.4)
    res = subprocess.run(["curl", "-sSfL", "--max-time", "180", "-A", UA, url], capture_output=True)
    if res.returncode:
        stop("could not fetch %s: %s" % (url, res.stderr.decode(errors="replace").strip()))
    return res.stdout


def stop(message):
    sys.exit("fetch_polyhaven: " + message)


def write_source(folder, slug, info, via):
    authors = ", ".join(info.get("authors", {}).keys()) or "Poly Haven"
    (folder / "source.json").write_text(json.dumps({
        "title": info.get("name", slug), "author": authors, "licence": "CC0 1.0",
        "url": "https://polyhaven.com/a/%s" % slug, "via": via, "fetched": date.today().isoformat()}, indent=1) + "\n", encoding="utf-8")


def main(argv):
    if len(argv) != 4 or argv[1] not in ("model", "texture", "hdri"):
        stop("usage: fetch_polyhaven.py model|texture|hdri <slug> <name>")
    kind, slug, name = argv[1:]
    info = json.loads(get("https://api.polyhaven.com/info/" + slug))
    files = json.loads(get("https://api.polyhaven.com/files/" + slug))
    if kind == "model":
        folder = ROOT / "assets" / "models" / name
        g = files["gltf"]["1k"]["gltf"]
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            main_file = tmp / (slug + "_1k.gltf")
            main_file.write_bytes(get(g["url"]))
            for rel, item in g.get("include", {}).items():
                dest = tmp / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(get(item["url"]))
            folder.mkdir(parents=True, exist_ok=True)
            res = subprocess.run([sys.executable, "-I", str(ROOT / "tools" / "gltf_to_glb.py"), str(main_file), str(folder / (slug + "_1k.glb"))],
                                 capture_output=True, text=True)
            if res.returncode:
                stop(res.stderr.strip() or res.stdout.strip())
        write_source(folder, slug, info, "Poly Haven public API (api.polyhaven.com/files/%s), 1k glTF joined into one .glb with tools/gltf_to_glb.py; nothing else changed" % slug)
        print("model %s -> %s" % (slug, folder))
    elif kind == "texture":
        folder = ROOT / "assets" / "textures" / name
        folder.mkdir(parents=True, exist_ok=True)
        lower = {k.lower(): k for k in files}
        wanted = [("diff", ["diffuse", "diff"]), ("nor_gl", ["nor_gl"]), ("arm", ["arm"])]
        if "arm" not in lower:
            wanted[2] = ("rough", ["rough", "roughness"])
        got = []
        for short, options in wanted:
            key = next((lower[o] for o in options if o in lower), None)
            if not key:
                continue
            item = files[key]["1k"].get("jpg") or files[key]["1k"].get("png")
            ext = ".jpg" if "jpg" in files[key]["1k"] else ".png"
            (folder / (short + "_1k" + ext)).write_bytes(get(item["url"]))
            got.append(short)
        if "diff" not in got:
            stop("%s has no diffuse map" % slug)
        write_source(folder, slug, info, "Poly Haven public API, 1k maps: %s; files renamed, not changed" % ", ".join(got))
        print("texture %s -> %s (%s)" % (slug, folder, ", ".join(got)))
    else:
        folder = ROOT / "assets" / "hdri" / name
        folder.mkdir(parents=True, exist_ok=True)
        item = files["hdri"]["1k"]["hdr"]
        (folder / (slug + "_1k.hdr")).write_bytes(get(item["url"]))
        write_source(folder, slug, info, "Poly Haven public API, 1k .hdr, not changed")
        print("hdri %s -> %s" % (slug, folder))


if __name__ == "__main__":
    main(sys.argv)
