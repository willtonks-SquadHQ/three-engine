#!/usr/bin/env python3
"""Join a .gltf and the files it names (.bin buffers, texture images) into one .glb, so pack.py can embed it.

    python3 -I 07-three-engine/tools/gltf_to_glb.py <model.gltf> <out.glb>

Buffers become one binary chunk; every image named by uri becomes a bufferView with its mimeType. Nothing in the
model is changed (no re-encoding, no compression). Images given as data: URIs are moved into the binary chunk too.
Standard library only.
"""
import base64
import json
import struct
import sys
from pathlib import Path

MIMES = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2"}


def stop(message):
    sys.exit("gltf_to_glb: " + message)


def load_uri(base, uri):
    if uri.startswith("data:"):
        head, _, data = uri.partition(",")
        return base64.b64decode(data) if ";base64" in head else data.encode()
    path = (base / uri.replace("%20", " ")).resolve()
    if not path.is_file():
        stop("the model names %s, which is not beside it" % uri)
    return path.read_bytes()


def pad(data, fill=b"\x00"):
    return data + fill * ((4 - len(data) % 4) % 4)


def main(argv):
    if len(argv) != 3:
        stop("usage: gltf_to_glb.py <model.gltf> <out.glb>")
    src, out = Path(argv[1]), Path(argv[2])
    try:
        gltf = json.loads(src.read_text(encoding="utf-8"))
    except (OSError, ValueError) as err:
        stop("could not read %s: %s" % (src, err))
    base = src.parent
    blob = bytearray()
    offsets = []
    for buf in gltf.get("buffers", []):
        data = load_uri(base, buf["uri"]) if "uri" in buf else b""
        offsets.append(len(blob))
        blob += pad(data)
    for view in gltf.get("bufferViews", []):
        view["byteOffset"] = view.get("byteOffset", 0) + offsets[view["buffer"]]
        view["buffer"] = 0
    for image in gltf.get("images", []):
        if "uri" not in image:
            continue
        uri = image.pop("uri")
        data = load_uri(base, uri)
        mime = image.get("mimeType") or (uri.split(";")[0][5:] if uri.startswith("data:") else MIMES.get(Path(uri).suffix.lower()))
        if not mime:
            stop("cannot tell what kind of image %s is" % uri)
        gltf.setdefault("bufferViews", []).append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
        image["bufferView"] = len(gltf["bufferViews"]) - 1
        image["mimeType"] = mime
        blob += pad(data)
    gltf["buffers"] = [{"byteLength": len(blob)}] if blob else []
    chunk_json = pad(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
    chunk_bin = bytes(blob)
    total = 12 + 8 + len(chunk_json) + (8 + len(chunk_bin) if chunk_bin else 0)
    with open(out, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(chunk_json), 0x4E4F534A) + chunk_json)
        if chunk_bin:
            f.write(struct.pack("<II", len(chunk_bin), 0x004E4942) + chunk_bin)
    print("gltf_to_glb: %s -> %s (%.1f MiB)" % (src.name, out, total / 1048576))


if __name__ == "__main__":
    main(sys.argv)
