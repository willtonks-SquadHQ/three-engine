# Licences and where things come from

*Claude's reading for Will, 15 December 2026. Not legal advice; borderline cases go to Zib's lawyer if Mark confirms there is one (see the HTML-Portfolio open questions).*

## The rule for this folder

**Open licences only** (Will, 7 Dec 2026 for decks, applied to 07 on 15 Dec 2026):

| Accepted | Conditions |
|---|---|
| CC0 1.0 / public domain | None. Credit anyway (good practice, and it records provenance) |
| MIT | Keep the copyright and licence notice with the code (the packer writes three.js's MIT notice into every page) |
| Apache 2.0 | Keep the licence and any NOTICE file; say if you changed it |
| CC BY 4.0 | Credit the author, link the licence, say if changed. Our `source.json` holds the credit; the packer writes it into the page |

**Not accepted:** CC BY-NC (non-commercial), CC BY-ND (no derivatives), CC BY-SA unless Will agrees (share-alike would bind our pages), "free for personal use", "royalty-free" store licences with no clear terms, anything with no stated licence, anything lifted from a website that doesn't grant a licence, game rips, trade-marked designs (brand logos, branded products, licensed characters).

## How each source is recorded

Every downloaded file sits in `assets/<kind>/<name>/` with a `source.json`:

```json
{"title": "…", "author": "…", "licence": "CC0 1.0", "url": "https://…", "via": "how fetched, anything changed", "fetched": "2026-12-15"}
```

`tools/pack.py` refuses an `asset:` import whose folder has no `source.json` with `licence` and `url`, and writes the credit into the built page. Every library entry's `meta.json` has a `source` block (`kind`, `ref`, `licence`, `url`), which the gallery shows on each card.

## Sources used

| Source | What | Licence | Notes |
|---|---|---|---|
| three.js r187 (npm `three@0.187.0`) | `vendor/three/` (library, every add-on, shaders) | MIT (copyright three.js authors) | Unedited; tarball sha1 matches the npm registry. `LICENSE` inside. Third-party files in `examples/jsm/libs/` carry their own licences (MIT, Apache 2.0, ISC, zlib): read the header before relying on one |
| three.js repository `examples/fonts` (tag r187) | `assets/fonts/` | Droid fonts only: **Apache 2.0** (NOTICE kept) | Helvetiker and Optimer left out (below) |
| Poly Haven (polyhaven.com), public API | Models, textures, HDRIs at 1k | CC0 1.0 | Their API is free for any use and asks for a User-Agent naming the tool (`tools/fetch_polyhaven.py` sends one) |
| Khronos glTF Sample Assets (github.com/KhronosGroup/glTF-Sample-Assets) | Test models showing glTF material features (sheen chair, iridescence lamp, clearcoat test, morph cube, toy car, fox) | Per model, from each `metadata.json`: CC0 1.0 or CC BY 4.0 | Skip models marked with trade marks or other licences. The fox is CC0 model + CC BY 4.0 rigging and conversion: credit all three |
| Our own work | `library/builder/`, `library/ours/`, `designs/`, kit, pages, tools, context | "SquadHQ (ours)" | Written fresh; no code copied from public sites |
| three.js examples (patterns) | Some library entries rewrite a pattern from an official three.js example | MIT | `source.kind: "three-example"`: the idea from an MIT example, our own code |

## Fonts left out: Helvetiker and Optimer

The three.js repository's `helvetiker` and `optimer` fonts are under the **MgOpen licence** (free to use and modify, but modified versions must be renamed and the font can't be sold on its own). It is permissive but **not on our accepted list**, and nothing used them, so they were removed on 15 Dec 2026. Use the Droid fonts (Apache 2.0). If a design ever needs Helvetiker, ask Will first.

## Vehicles, people and machines

Some free models are vehicles (the Khronos toy car), and the WebGPU city generator makes cars and people. That's fine in the library (neutral reference material), but **TradiePitch's rule is no people, vehicles or machines** (they looked tacky). Don't carry those into pitch scenes.

## Trade marks and real products

- Don't model or name branded products in a way that suggests endorsement (Colorbond colour names, a particular brand's roof sheet profile name, logos on tools).
- Generic forms are fine: "corrugated roof sheet", "trapezoidal sheet", "a 90 × 45 stud".
- Our made-up brands (Fernhollow Distillery, Pocket Planet, Vantablock Cycles, Saltwater Kiln, Ironbark Lane Homes…) are safe to use in designs.

## Learning from public three.js sites

The HTML-Portfolio rules apply: public sites are reference only. Record the idea in words ("particles form the logo, then scatter on scroll") and write the code from scratch. Don't copy code, shaders, models, textures or HDRIs from a site, even if it is open in DevTools. A shader posted on a site without a licence is all rights reserved. ShaderToy shaders are CC BY-NC-SA by default unless the author says otherwise: **not usable**.

## Checklist before adding anything downloaded

1. Find the licence on the source's own page or file (not a third-party mirror).
2. It is on the accepted list.
3. robots.txt and terms allow the download method (prefer an official API or repository).
4. `source.json` written with title, author, licence, url, via, fetched date.
5. File reduced to 1k textures, one `.glb`, no extra files.
6. Build the page and look at the thumbnail.
