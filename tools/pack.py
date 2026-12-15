#!/usr/bin/env python3
"""Pack a three.js entry module into one HTML file that works offline (07-three-engine's packer).

    python3 -I 07-three-engine/tools/pack.py <entry.js> <out.html> [--page=<page.html>] [--set=key=value ...] [--data=<json file>]

What an entry may import:
- 'three', 'three/webgpu', 'three/tsl'        -> vendor/three/build/ (three.js r187, unedited, MIT)
- 'three/addons/<path>.js'                    -> vendor/three/examples/jsm/<path>.js (every add-on in r187)
- './…' or '../…' anywhere inside 07-three-engine (kit/, library/, designs/, .build/)
- 'asset:<path under assets/>'                -> a module whose default export is the file as a data: URL,
                                                 so GLTFLoader, TextureLoader or HDRLoader can load it with no server.
                                                 The asset folder's source.json (where it came from, licence) is
                                                 written into the page beside three.js's licence.

The page (default pages/viewer.html) marks where things go with <!--three--> and may use {{key}} for words given
with --set=key=value; {{data}} takes the --data file's JSON, made safe for a <script type="application/json">.
Every module travels as plain text and is joined up in the browser, so no server is needed (the same method
as 06-skills/three-engine/pack_three.py). Standard library only.
"""
import base64
import html
import json
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor" / "three"
ASSETS = ROOT / "assets"
BARE = {"three": "build/three.module.js", "three/webgpu": "build/three.webgpu.js", "three/tsl": "build/three.tsl.js"}
MIME = {".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".hdr": "image/vnd.radiance", ".exr": "image/x-exr",
        ".ktx2": "image/ktx2", ".json": "application/json", ".typeface.json": "application/json", ".ttf": "font/ttf",
        ".obj": "text/plain", ".stl": "model/stl", ".ply": "application/octet-stream", ".fbx": "application/octet-stream"}
IMPORT_RULE = re.compile(r"""((?:^|[;\s])(?:import|export)\b[^'"();]*?\bfrom\s*|(?:^|[;\s])import\s*(?:\(\s*)?)(["'])([^"']+)\2""", re.M)
LOADER = """(function () {
  var made = {};
  function link(key) {
    if (made[key]) return made[key];
    var tag = document.querySelector('script[data-module="' + key + '"]');
    if (!tag) throw new Error('module not packed: ' + key);
    var text = tag.textContent.replace(/three-mod:([^'"]+)/g, function (whole, needs) { return link(needs); });
    return (made[key] = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })));
  }
  import(link('%s')).catch(function (err) {
    document.documentElement.classList.add('no-three');
    if (window.console) window.console.error(err);
  });
})();"""


def stop(message):
    sys.exit("pack: " + message)


def read(path, what):
    try:
        return path.read_text(encoding="utf-8")
    except (FileNotFoundError, IsADirectoryError):
        stop("%s not found: %s" % (what, path))


def asset_module(name):
    """'asset:models/foo/foo.glb' -> (module text, licence note)."""
    path = (ASSETS / name).resolve()
    if ASSETS.resolve() not in path.parents or not path.is_file():
        stop("asset not found under assets/: %s" % name)
    folder = path.parent
    while folder != ASSETS.resolve() and not (folder / "source.json").is_file():
        folder = folder.parent
    if not (folder / "source.json").is_file():
        stop("asset %s has no source.json beside it (where it came from and its licence)" % name)
    try:
        src = json.loads((folder / "source.json").read_text(encoding="utf-8"))
    except ValueError as err:
        stop("%s/source.json is not valid JSON: %s" % (folder, err))
    if not src.get("licence") or not src.get("url"):
        stop("%s/source.json needs a licence and a url" % folder)
    suffix = ".typeface.json" if path.name.endswith(".typeface.json") else path.suffix.lower()
    mime = MIME.get(suffix) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    note = "%s: %s by %s, %s (%s)" % (name, src.get("title", path.name), src.get("author", "unknown"), src["licence"], src["url"])
    return "export default 'data:%s;base64,%s';\n" % (mime, data), note


def pack(entry):
    """Every module the entry needs, imports rewritten to three-mod:<key>; plus the licence notes of embedded assets."""
    found, trail, notes = {}, [], []

    def gather(key, path):
        if key in found:
            return
        found[key] = ""
        trail.append(key)
        source = read(path, "module")
        in_build = (VENDOR / "build").resolve() in path.resolve().parents

        def swap(match):
            name = match.group(3)
            if "//" in source[source.rfind("\n", 0, match.start(2)) + 1:match.start(2)]:
                return match.group(0)   # a line comment
            if in_build and not name.startswith(".") and name not in BARE:
                return match.group(0)
            if name in BARE:
                target = "three/" + BARE[name]
                where = VENDOR / BARE[name]
            elif name.startswith("three/addons/"):
                rel = name[len("three/addons/"):]
                target, where = "three/examples/jsm/" + rel, VENDOR / "examples" / "jsm" / rel
                if not where.is_file():
                    stop("%s imports %s, which is not in three.js r187's add-ons" % (path.name, name))
            elif name.startswith("asset:"):
                target = "asset/" + name[len("asset:"):]
                if target not in found:
                    found[target], note = asset_module(name[len("asset:"):])
                    notes.append(note)
                return "%s%sthree-mod:%s%s" % (match.group(1), match.group(2), target, match.group(2))
            elif name.startswith("."):
                where = (path.parent / name).resolve()
                if not where.is_file():
                    stop("%s imports %s, which does not exist" % (path.name, name))
                if VENDOR.resolve() in where.parents:
                    target = "three/" + where.relative_to(VENDOR.resolve()).as_posix()
                elif ROOT.resolve() in where.parents:
                    target = "app/" + where.relative_to(ROOT.resolve()).as_posix()
                else:
                    stop("%s imports a file outside 07-three-engine: %s" % (path.name, name))
            else:
                stop("%s imports '%s': only three, three/addons/…, asset:… and files in 07-three-engine can be packed (no network)" % (path.name, name))
            if target in trail:
                stop("%s imports %s, which is already importing it (a loop)" % (path.name, name))
            gather(target, where)
            return "%s%sthree-mod:%s%s" % (match.group(1), match.group(2), target, match.group(2))

        parts = re.split(r"(/\*.*?\*/)", source, flags=re.S)   # import lines quoted in block comments are left alone
        text = "".join(part if i % 2 else IMPORT_RULE.sub(swap, part) for i, part in enumerate(parts))
        found[key] = re.sub(r"</(script)", r"<\\/\1", text, flags=re.I)
        trail.pop()

    entry = entry.resolve()
    if ROOT.resolve() not in entry.parents:
        stop("the entry must sit inside 07-three-engine: %s" % entry)
    first = "app/" + entry.relative_to(ROOT.resolve()).as_posix()
    gather(first, entry)
    return first, found, notes


def build_page(entry, out, page_file=None, words=None, data=None):
    """Pack entry into page_file and write out. Returns the size in bytes. Used by build.py as well as the command line."""
    page = read(page_file or ROOT / "pages" / "viewer.html", "page")
    if "<!--three-->" not in page:
        stop("the page needs a <!--three--> marker")
    first, modules, notes = pack(Path(entry))
    tags = "\n".join('<script type="text/plain" data-module="%s">\n%s\n</script>' % (key, text) for key, text in modules.items())
    licence = read(VENDOR / "LICENSE", "three.js licence").strip()
    credits = ("\nEmbedded assets:\n" + "\n".join(notes)) if notes else ""
    three = "<!--\nthree.js r187, unedited, under the MIT licence:\n%s%s\n-->\n%s\n<script>\n%s\n</script>" % (
        licence.replace("--", "- -"), credits.replace("--", "- -"), tags, LOADER % first)
    words = dict(words or {})
    safe_json = json.dumps(data if data is not None else {}, ensure_ascii=False).replace("<", "\\u003c")
    page = page.replace("{{data}}", safe_json)
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: html.escape(str(words.get(m.group(1), ""))), page)
    page = page.replace("<!--three-->", three)
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    return len(page.encode("utf-8")), len(modules), notes


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--")]
    if len(args) != 2:
        stop("usage: pack.py <entry.js> <out.html> [--page=…] [--set=key=value …] [--data=<json file>]")
    page_file, words, data = None, {}, None
    for flag in flags:
        name, _, value = flag.partition("=")
        if name == "--page":
            page_file = Path(value)
        elif name == "--set" and "=" in value:
            key, _, word = value.partition("=")
            words[key] = word
        elif name == "--data":
            try:
                data = json.loads(read(Path(value), "data file"))
            except ValueError as err:
                stop("the data file is not valid JSON: %s" % err)
        else:
            stop("unknown option: " + flag)
    size, count, notes = build_page(Path(args[0]), Path(args[1]), page_file, words, data)
    print("pack: %d modules, %d assets -> %s (%.1f MiB)" % (count, len(notes), args[1], size / 1048576))


if __name__ == "__main__":
    main()
