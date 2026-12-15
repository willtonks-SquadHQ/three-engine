#!/usr/bin/env python3
"""Write context/19-addons-catalogue.md: every three.js add-on in vendor/three/examples/jsm.

For each module it records the import path, what it exports, a one-line summary taken from the
module's own doc comment, and flags: needs the WebGPU build (imports three/webgpu or three/tsl),
fetches from the network (a CDN or https URL in the code), or carries a deprecation note.

Usage:
    python3 -I 07-three-engine/tools/addons_catalogue.py            # write the catalogue
    python3 -I 07-three-engine/tools/addons_catalogue.py --check    # fail if the file is out of date

Standard library only.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSM = ROOT / "vendor" / "three" / "examples" / "jsm"
OUT = ROOT / "context" / "19-addons-catalogue.md"
CORE = ROOT / "vendor" / "three" / "src" / "constants.js"

EXPORT_DECL = re.compile(r"^export\s+(?:default\s+)?(?:async\s+)?(?:class|function\*?|const|let|var)\s+([A-Za-z_$][\w$]*)", re.M)
EXPORT_LIST = re.compile(r"^export\s*\{([^}]*)\}", re.M)
DOC_BLOCK = re.compile(r"/\*\*(.*?)\*/", re.S)
WEBGPU = re.compile(r"""from\s+['"]three/(?:webgpu|tsl)['"]""")
NETWORK = re.compile(r"""['"`](https?://[^'"`\s]+?\.(?:js|mjs|wasm|json|glb|gltf)(?:[?#][^'"`\s]*)?)['"`]""")
DEPRECATED = re.compile(r"@deprecated[^\n]*|has been (?:deprecated|removed|renamed)", re.I)

# Plain-words notes for folders, so the catalogue reads as a guide and not only a list.
FOLDER_NOTES = {
    "root": "`Addons.js` re-exports most add-ons from one path. It pulls in a lot of code: import the individual files instead.",
    "animation": "Helpers for keyframe animation and inverse kinematics.",
    "capabilities": "Feature tests: does this browser have WebGL 2 or WebGPU.",
    "controls": "Camera and object controls (orbit, fly, first person, transform gizmo). See `10-interaction.md`.",
    "csm": "Cascaded shadow maps for big outdoor scenes (WebGL), plus the node version.",
    "curves": "Named 3D curves and NURBS curves, surfaces and volumes.",
    "effects": "Whole-render effects: ASCII art, stereo, anaglyph, toon outlines.",
    "environments": "Environments with no image file (studio room, flat colour, debug room). See `08-environment-and-sky.md`.",
    "exporters": "Save scenes or images to files (glTF, OBJ, STL, PLY, USDZ, EXR, KTX2, Draco).",
    "generators": "Procedural worlds (trees, terrain, forest, city) built with node materials: WebGPU. See `14-webgpu-and-tsl.md`.",
    "geometries": "Extra shapes: rounded box, text, parametric, loft, convex hull, decal, teapot. See `03-geometry.md`.",
    "gpgpu": "GPU sorting for compute pipelines (WebGPU).",
    "helpers": "Visual debugging helpers (normals, tangents, light probes, view cube, octree).",
    "inspector": "A renderer inspector panel (WebGPU), for development only.",
    "interaction": "Pointer interaction that keeps live HTML aligned with meshes (experimental HTML-in-canvas).",
    "interactive": "HTML drawn into 3D, selection boxes and interactive groups (XR-friendly).",
    "lighting": "Advanced lighting: clustered and dynamic lights, light probe grids, light mapper, voxel global illumination.",
    "lights": "Extra lights: SunLight with cascaded shadows, light probe generator, RectAreaLight set-up.",
    "lines": "Thick lines (`Line2`, `LineSegments2`, `Wireframe`). See `15-text-lines-points.md`.",
    "loaders": "File loaders. Prefer glTF; see `07-models-and-loaders.md` for which work in packed offline pages.",
    "materials": "A few special materials (LDraw lines, a procedural wood node material).",
    "math": "Noise, convex hull, octree, OBB, capsule, colour helpers, surface sampler, lookup tables.",
    "misc": "Odds and ends: GPU computation renderer, convex breaker, sculpting, roller coaster, tube painter, progressive light maps.",
    "modifiers": "Change existing geometry: simplify, tessellate, edge split, bend along a curve.",
    "objects": "Ready-made objects: sky, water, reflector, refractor, marching cubes, lens flare, grounded skybox, Gaussian splats.",
    "offscreen": "Demo modules for rendering in a worker with OffscreenCanvas.",
    "physics": "Wrappers for Ammo, Jolt and Rapier. **All three load their engine from a CDN**, so they do not work in our offline pages.",
    "pipelines": "Experimental drawing pipelines (meshlets, visibility buffer) for WebGPU.",
    "postprocessing": "`EffectComposer` and its passes (WebGL). See `12-post-processing.md`.",
    "renderers": "Other ways to draw: CSS2D and CSS3D (HTML in 3D), SVG renderer, projector.",
    "shaders": "Full-screen shader definitions for `ShaderPass`, plus a few used by objects and passes.",
    "textures": "Procedural texture makers.",
    "transpiler": "Turns GLSL (and ShaderToy code) into TSL or WGSL.",
    "tsl": "TSL node modules: display effects, lighting, shadows, maths, utilities (WebGPU, or WebGL through the experimental nodes handler).",
    "utils": "Geometry, scene, skeleton, camera, colour and texture utilities.",
    "webxr": "VR and AR buttons, controllers, hands, planes, estimated light.",
}


TOP_LEVEL = re.compile(r"\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:class\s|function[\s*]|(?:const|let|var)\s+(?!_)[A-Za-z$])")


def clean(block):
    lines = []
    for raw in block.splitlines():
        line = raw.strip().lstrip("*").strip()
        if line.startswith("@") or line.startswith("```"):
            break
        lines.append(line)
    words = " ".join(l for l in lines if l).strip()
    if len(words) < 12 or words.lower().startswith(("eslint", "@license", "this file is part", "copyright")):
        return ""
    words = re.sub(r"\{@link ([^}|]+)(?:\|[^}]*)?\}", r"\1", words)
    words = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", words)
    sentence = re.split(r"(?<=[.!?])\s", words, maxsplit=1)[0]
    if len(sentence) > 220:
        sentence = sentence[:217].rsplit(" ", 1)[0] + "…"
    return sentence.replace("|", "\\|")


def summary(text):
    """First sentence of the doc comment on the module's first top-level declaration, else any doc comment."""
    blocks = list(DOC_BLOCK.finditer(text))
    for m in blocks:
        if TOP_LEVEL.match(text, m.end()):
            found = clean(m.group(1))
            if found:
                return found
    for m in blocks:
        found = clean(m.group(1))
        if found:
            return found
    lead = []
    for line in text.splitlines():
        if line.startswith("//"):
            lead.append(line.lstrip("/ ").strip())
        elif line.strip() and lead:
            break
    return clean("\n".join(lead)) if lead else ""


def exports(text):
    names = EXPORT_DECL.findall(text)
    for group in EXPORT_LIST.findall(text):
        for part in group.split(","):
            part = part.strip()
            if not part:
                continue
            names.append(part.split(" as ")[-1].strip())
    seen, out = set(), []
    for n in names:
        if n not in seen:
            seen.add(n)
            out.append(n)
    return out


def flags(text):
    out = []
    if WEBGPU.search(text):
        out.append("WebGPU")
    urls = NETWORK.findall(text)
    if urls:
        out.append("network")
    if DEPRECATED.search(text):
        out.append("deprecation note")
    return out


def revision():
    try:
        m = re.search(r"REVISION\s*=\s*'(\d+)'", CORE.read_text(encoding="utf-8"))
        return m.group(1) if m else "?"
    except OSError:
        return "?"


def build():
    if not JSM.is_dir():
        sys.exit(f"addons_catalogue: cannot find {JSM}. Is vendor/three in place?")
    folders = {}
    totals = {"modules": 0, "WebGPU": 0, "network": 0, "deprecation note": 0}
    for path in sorted(JSM.rglob("*.js")):
        rel = path.relative_to(JSM)
        top = rel.parts[0] if len(rel.parts) > 1 else "root"
        if top == "libs":
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as err:
            print(f"addons_catalogue: skipped {rel}: {err}", file=sys.stderr)
            continue
        f = flags(text)
        totals["modules"] += 1
        for k in f:
            totals[k] += 1
        folders.setdefault(top, []).append({
            "path": "three/addons/" + rel.as_posix(),
            "exports": exports(text),
            "summary": summary(text),
            "flags": f,
        })

    libs = sorted(p.name for p in (JSM / "libs").iterdir()) if (JSM / "libs").is_dir() else []

    out = []
    out.append("# three.js add-ons catalogue")
    out.append("")
    out.append(f"*Generated by `tools/addons_catalogue.py` from `vendor/three/examples/jsm/` (three.js r{revision()}). Do not edit by hand: rerun the tool after a vendor update.*")
    out.append("")
    out.append(f"{totals['modules']} modules in {len(folders)} folders, not counting `libs/`. "
               f"Flags: **WebGPU** = imports `three/webgpu` or `three/tsl` ({totals['WebGPU']} modules; needs the WebGPU build, or the experimental WebGL nodes handler); "
               f"**network** = has an https URL to a script, wasm, or model in its code ({totals['network']}; check before using in an offline page); "
               f"**deprecation note** = something in it is deprecated or removed ({totals['deprecation note']}; see `20-deprecations-r187.md`).")
    out.append("")
    out.append("Import any of these in a `shape.js` or `scene.js` with its path, e.g. `import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';`. `tools/pack.py` resolves them from `vendor/three/examples/jsm/`.")
    out.append("")
    out.append("## Folders")
    out.append("")
    out.append("| Folder | Modules | What it holds |")
    out.append("|---|---|---|")
    for top in sorted(folders):
        out.append(f"| [`{top}/`](#{top}) | {len(folders[top])} | {FOLDER_NOTES.get(top, '')} |")
    out.append(f"| `libs/` | {len(libs)} | Third-party libraries shipped with three.js, each under its own licence (see below) |")
    out.append("")
    for top in sorted(folders):
        out.append(f"## {top}")
        out.append("")
        if FOLDER_NOTES.get(top):
            out.append(FOLDER_NOTES[top])
            out.append("")
        out.append("| Import path | Exports | Flags | What it is |")
        out.append("|---|---|---|---|")
        for m in folders[top]:
            names = ", ".join(f"`{n}`" for n in m["exports"][:8])
            if len(m["exports"]) > 8:
                names += f" (+{len(m['exports']) - 8} more)"
            out.append(f"| `{m['path']}` | {names} | {', '.join(m['flags'])} | {m['summary']} |")
        out.append("")
    out.append("## libs")
    out.append("")
    out.append("Third-party code bundled in the npm package. Read each file's header for its licence before relying on it. Notes on the ones we use:")
    out.append("")
    notes = {
        "meshopt_decoder.module.js": "meshoptimizer decoder (MIT), WebAssembly embedded as text: works offline with `GLTFLoader.setMeshoptDecoder`",
        "tween.module.js": "tween.js (MIT): tweening",
        "stats.module.js": "stats.js (MIT): FPS panel for development",
        "lil-gui.module.min.js": "lil-gui (MIT): quick parameter panels for development",
        "fflate.module.js": "fflate (MIT): zip and gzip, used by some loaders",
        "draco": "Draco decoder (Apache 2.0): loaded by path in a worker, so not usable in packed pages as is",
        "basis": "Basis Universal transcoder (Apache 2.0): loaded by path in a worker, same limit",
        "potpack.module.js": "potpack (ISC): rectangle packing for atlases",
        "mikktspace.module.js": "MikkTSpace tangents (WebAssembly)",
    }
    for name in libs:
        out.append(f"- `{name}`" + (f": {notes[name]}" if name in notes else ""))
    out.append("")
    return "\n".join(out)


def main(argv):
    text = build()
    if "--check" in argv:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != text:
            sys.exit("addons_catalogue: context/19-addons-catalogue.md is out of date; rerun without --check")
        print("addons_catalogue: up to date")
        return
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding="utf-8")
    print(f"addons_catalogue: wrote {OUT.relative_to(ROOT)} ({len(text) // 1024} KiB)")


if __name__ == "__main__":
    main(sys.argv[1:])
