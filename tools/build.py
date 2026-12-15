#!/usr/bin/env python3
"""Build the 07-three-engine gallery from library/ and designs/.

    python3 -I 07-three-engine/tools/build.py [--only=<id>[,<id>…]] [--no-pages] [--no-studio]

- Checks every meta.json (fields, unique ids that match their folder, a licence and a source url).
- library/<shelf>/<id>/shape.js  -> gallery/pages/<id>.html   (one shape in the viewer, pages/viewer.html)
- designs/<id>/scene.js          -> gallery/pages/<id>.html   (a full-screen scene, pages/design.html)
- every library shape that embeds no asset -> gallery/studio.html (one page, three.js once, switch between shapes)
- gallery/index.html: a card per entry, with its thumbnail from gallery/thumbs/<id>.jpg when tools/thumbs.py has made one.
Pages in gallery/pages/ are built output (2 to 3 MiB each, mostly three.js) and are not kept in git.
Standard library only.
"""
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import pack  # noqa: E402

SHELVES = {
    "core": "Core shapes",
    "addons": "Add-on shapes",
    "curves": "Curves and surfaces",
    "text": "Type in 3D",
    "materials": "Materials and light",
    "models": "Free models",
    "builder": "Builder shelf",
    "ours": "Made here",
}
KINDS = {"three-core", "three-addon", "three-example", "model", "texture", "ours"}
REQUIRED = ("id", "name", "about", "tags", "source")
ID_RULE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def stop(message):
    sys.exit("build: " + message)


def load_entries():
    entries, problems, seen = [], [], {}
    for meta_file in sorted(list(ROOT.glob("library/*/*/meta.json")) + list(ROOT.glob("designs/*/meta.json"))):
        folder = meta_file.parent
        is_design = folder.parent.name == "designs"
        where = meta_file.relative_to(ROOT).as_posix()
        try:
            meta = json.loads(meta_file.read_text(encoding="utf-8"))
        except ValueError as err:
            problems.append("%s is not valid JSON: %s" % (where, err))
            continue
        missing = [k for k in REQUIRED if not meta.get(k)]
        if missing:
            problems.append("%s is missing %s" % (where, ", ".join(missing)))
            continue
        if meta["id"] != folder.name or not ID_RULE.match(meta["id"]):
            problems.append("%s: id %r must match its folder name and be lower-case-with-hyphens" % (where, meta["id"]))
        if meta["id"] in seen:
            problems.append("%s: id %s is already used by %s" % (where, meta["id"], seen[meta["id"]]))
        seen[meta["id"]] = where
        src = meta["source"]
        if src.get("kind") not in KINDS or not src.get("licence") or not src.get("url"):
            problems.append("%s: source needs kind (one of %s), licence and url" % (where, ", ".join(sorted(KINDS))))
        code = folder / ("scene.js" if is_design else "shape.js")
        if not code.is_file():
            problems.append("%s has no %s" % (where, code.name))
            continue
        if is_design:
            meta["shelf"] = "designs"
        elif folder.parent.name not in SHELVES:
            problems.append("%s sits on an unknown shelf %r (shelves: %s)" % (where, folder.parent.name, ", ".join(SHELVES)))
            continue
        else:
            meta["shelf"] = folder.parent.name
        meta["design"] = is_design
        meta["code"] = code.relative_to(ROOT).as_posix()
        meta["assets"] = "asset:" in code.read_text(encoding="utf-8")
        entries.append(meta)
    if problems:
        stop("fix these first:\n  " + "\n  ".join(problems))
    return entries


def shelf_name(meta):
    return "Designs" if meta["design"] else SHELVES[meta["shelf"]]


def source_line(meta):
    src = meta["source"]
    who = (" by " + src["author"]) if src.get("author") else ""
    return "%s%s · %s" % (src.get("ref") or src.get("title") or "", who, src["licence"])


def viewer_options(meta):
    return {k: meta[k] for k in ("id", "zoom", "float", "shadows") if k in meta}


def build_page(meta):
    build_dir = ROOT / ".build"
    build_dir.mkdir(exist_ok=True)
    entry = build_dir / (meta["id"] + ".js")
    if meta["design"]:
        entry.write_text(
            "import { runDesign } from '../kit/design.js';\nimport build from '../%s';\nrunDesign(build, %s);\n"
            % (meta["code"], json.dumps(viewer_options(meta))), encoding="utf-8")
        page = ROOT / "pages" / "design.html"
    else:
        entry.write_text(
            "import { showShape } from '../kit/viewer.js';\nimport build from '../%s';\nshowShape(build, %s);\n"
            % (meta["code"], json.dumps(viewer_options(meta))), encoding="utf-8")
        page = ROOT / "pages" / "viewer.html"
    words = {"name": meta["name"], "shelf": shelf_name(meta), "about": meta["about"],
             "source": source_line(meta), "tags": " · ".join(meta["tags"])}
    size, count, notes = pack.build_page(entry, ROOT / "gallery" / "pages" / (meta["id"] + ".html"), page, words)
    return size


def build_studio(entries):
    shapes = [m for m in entries if not m["design"] and not m["assets"]]
    lines = ["import { runStudio } from '../kit/studio.js';"]
    for i, m in enumerate(shapes):
        lines.append("import s%d from '../%s';" % (i, m["code"]))
    lines.append("runStudio({%s});" % ", ".join("%s: s%d" % (json.dumps(m["id"]), i) for i, m in enumerate(shapes)))
    entry = ROOT / ".build" / "studio.js"
    entry.parent.mkdir(exist_ok=True)
    entry.write_text("\n".join(lines) + "\n", encoding="utf-8")
    data = [{"id": m["id"], "name": m["name"], "shelf": shelf_name(m), "about": m["about"], "source": source_line(m),
             "tags": m["tags"], "options": viewer_options(m)} for m in shapes]
    size, count, notes = pack.build_page(entry, ROOT / "gallery" / "studio.html", ROOT / "pages" / "studio.html", {}, data)
    return len(shapes), size


def build_index(entries, studio_ids):
    thumbs = ROOT / "gallery" / "thumbs"
    data = []
    for m in entries:
        data.append({"id": m["id"], "name": m["name"], "shelf": shelf_name(m), "about": m["about"], "tags": m["tags"],
                     "licence": m["source"]["licence"], "kind": m["source"]["kind"], "source": source_line(m),
                     "url": m["source"]["url"], "thumb": ("thumbs/%s.jpg" % m["id"]) if (thumbs / (m["id"] + ".jpg")).is_file() else "",
                     "studio": m["id"] in studio_ids})
    order = list(SHELVES.values()) + ["Designs"]
    data.sort(key=lambda d: (order.index(d["shelf"]), d["name"].lower()))
    template = (ROOT / "pages" / "index.html").read_text(encoding="utf-8")
    out = template.replace("{{data}}", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
    out = out.replace("{{count}}", str(len(data)))
    (ROOT / "gallery" / "index.html").write_text(out, encoding="utf-8")


def main(argv):
    only = None
    for a in argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
        elif a not in ("--no-pages", "--no-studio"):
            stop("unknown option: " + a)
    entries = load_entries()
    if only:
        unknown = only - {m["id"] for m in entries}
        if unknown:
            stop("no entry called %s" % ", ".join(sorted(unknown)))
    total = 0
    if "--no-pages" not in argv:
        for m in entries:
            if only and m["id"] not in only:
                continue
            size = build_page(m)
            total += size
            print("  %-28s %5.1f MiB" % (m["id"], size / 1048576))
    studio_ids = {m["id"] for m in entries if not m["design"] and not m["assets"]}
    if "--no-studio" not in argv and not only:
        n, size = build_studio(entries)
        print("studio: %d shapes in one page (%.1f MiB)" % (n, size / 1048576))
    build_index(entries, studio_ids)
    print("build: %d entries (%d designs) -> gallery/index.html" % (len(entries), sum(m["design"] for m in entries)))


if __name__ == "__main__":
    main(sys.argv)
