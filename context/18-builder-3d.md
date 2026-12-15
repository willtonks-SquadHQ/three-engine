# Building and construction in 3D

*For the `library/builder/` shelf and builder-themed designs. Sizes are typical Australian residential practice, given as a modelling guide only: **not engineering, not a substitute for AS 1684, the NCC or an engineer's design**. Say so on any page that shows them.*

## Conventions for this folder

| Convention | Value |
|---|---|
| Units | Metres in code (1 unit = 1 m); show millimetres in labels (`3600 mm`), Australian style with a space before the unit |
| Up | +Y |
| North | −Z (a plan drawn with +Y as north, extruded then `rotateX(-π/2)`, ends up with north towards −Z) |
| Ground | y = 0 is finished ground level (or top of slab for frame parts, say which in `about`) |
| Origin | A part's origin at its base, at one end or the centre; say which in a comment |
| Shared helpers | `library/builder/_lib/parts.js`: `materials(palette)` (timber, treated, hardwood, steel, galv, concrete, brick, mortar, sheet, plaster, cladding, glass, ground, rebar…), `box(w, h, d, mat, x, y, z)`, `stick2d(x1, y1, x2, y2, depth, thick, mat, z)` for planar frames, and a 3D member between points |
| Colour | Real material colours for the material, `palette.accent` for highlights (setting-out string, a selected member) |
| Instancing | Repeated members (studs, battens, bricks, sleepers, rafters) as `InstancedMesh` |

## Timber sizes (machine-graded pine, typical)

Sections are written depth × thickness in mm. In code: `0.09 × 0.045`.

| Size (mm) | Common use |
|---|---|
| 70 × 35 | Internal non-load-bearing studs, battens (older work) |
| 90 × 35 | Studs, plates (light) |
| 90 × 45 | **The standard stud and plate** in external and load-bearing walls |
| 140 × 45 | Plates and studs in taller walls, bearers in some spans |
| 190 × 45, 240 × 45, 290 × 45 | Floor joists, rafters, beams, lintels (spans from tables) |
| 70 × 35 / 70 × 45 | Ceiling and roof battens (or steel top-hat battens) |
| Hardwood or LVL | Lintels over wider openings, beams (often 240 × 45 or deeper LVL; a laminated look in the model) |

Stock lengths in 0.3 m steps (2.4, 2.7, 3.0 … 6.0 m).

## Wall frames

| Part | Typical |
|---|---|
| Wall height | 2.4 m (standard ceiling), 2.55 m, 2.7 m common in new homes |
| Bottom plate | One 90 × 45 on the slab |
| Top plate | Two 90 × 45 (double top plate) on load-bearing walls |
| Studs | 90 × 45 at **450 mm** centres (or 600 mm) |
| Noggings | One row about halfway up, staggered so they can be nailed through the studs; spacing up to ~1.35 m between rows |
| Openings | Jamb studs (full height) each side, a lintel across the top, jack studs (cripples) above the lintel to the top plate, a sill trimmer and short studs under a window |
| Bracing | Diagonal metal strap braces in an X, or structural sheet bracing (ply) on parts of walls |
| Corners | Three studs, or two studs and blocking, so linings have something to fix to |

Model the frame with members as boxes (`stick2d` for anything angled), studs instanced, and a slightly different colour for lintels (hardwood or LVL) and bracing (galvanised).

## Roofs

| Form | Description | Model |
|---|---|---|
| Gable | Two slopes meeting at a ridge; triangular gable ends | Two planes and two triangles (see `03-geometry.md`) or trusses at 600 or 900 centres |
| Hip | Slopes on all four sides meeting at hips and a shorter ridge | On a rectangle `L × W` with pitch `p`: ridge length `L − W`, height `W/2 · tan p` |
| Skillion | One slope | One tilted plane on a taller back wall |
| Dutch gable | Hip with a small gable at the top | Hip plus a gable box |
| Flat (low pitch) | 1° to 5°, hidden behind a parapet | Plane with a fall |

| Item | Typical |
|---|---|
| Pitch | 22.5° (common tiled hip), 15° to 25° sheet roofs, 5° skillion and low pitch, 30°+ steep feature roofs |
| Eaves | 450 to 600 mm overhang |
| Trusses | Prefabricated at 600 mm (sheet) or 900 mm (tile) centres; Fink (W web) for spans to ~10 m, Howe for heavier, scissor for raked ceilings |
| Roof battens | 70 × 35 timber or steel top-hat at ~900 to 1200 mm for sheet |
| Corrugated sheet | 762 mm cover width, 16 to 17 mm rib depth, sine profile at 76.2 mm pitch |
| Trimdek-style trapezoidal sheet | ~760 mm cover, deeper ribs (generic profile only; brand names are trade marks) |
| Tiles | Concrete or terracotta, ~420 × 330 mm, laid in courses with ~340 mm gauge |
| Fascia and gutter | Fascia at rafter ends; quad or half-round gutter |

Rafter length for a gable of span `s` and pitch `p` (to the ridge, excluding eaves): `(s / 2) / cos(p)`. Hip rafter on a 45° plan: `√2 · (s / 2) / cos(atan(tan p / √2))`... simpler to compute 3D distance between the corner and the ridge end point.

## Slabs and footings

| Item | Typical |
|---|---|
| Waffle pod slab | 85 to 100 mm top slab over polystyrene pods (~1090 × 1090 mm, 175 to 300 mm deep) with ribs between; edge beams around |
| Raft slab | 100 mm slab with deeper edge and internal beams (300 to 600 mm deep, ~300 mm wide) |
| Strip footings | ~450 mm wide, 300 to 500 mm deep under walls |
| Pad footings | ~450 to 600 mm square under posts |
| Reinforcement | Mesh (SL72, SL82: 200 mm square grid) in the slab, bars in beams; show as thin lines or a grid texture |
| Damp-proof membrane | Plastic under the slab (a thin dark plane) |
| Slab height | ~150 mm above finished ground |

The pod grid is a lovely instanced model: pods as boxes, ribs as the gaps, mesh as a `GridHelper`-like line grid on top.

## Brick veneer and masonry

| Item | Typical |
|---|---|
| Standard brick | 230 × 110 × 76 mm |
| Mortar joint | 10 mm |
| Course height | 86 mm (76 + 10); 7 courses ≈ 600 mm |
| Brick + joint length | 240 mm |
| Cavity | ~40 to 50 mm between veneer and frame, with ties |
| Bonds | **Stretcher** (half-brick offset each course, normal for veneer), English (alternating header and stretcher courses), Flemish (alternating in each course), stack (no offset, decorative) |

Instance bricks: one `InstancedMesh` of 0.23 × 0.076 × 0.11 boxes, positions from the bond rule, tiny random colour variation per brick (`setColorAt`), and a mortar box behind. A wall of 3 000 bricks is one draw call.

## Decks, pergolas, stairs

| Item | Typical |
|---|---|
| Deck posts | 90 × 90 treated (H4 in ground) on stirrups or pads |
| Bearers | 2 × 140 × 45 or 190 × 45 at ~1.8 m spacing |
| Joists | 140 × 45 or 90 × 45 at **450 mm** centres |
| Decking boards | 90 × 19 or 140 × 21 hardwood or composite, ~5 mm gaps |
| Pergola | 90 × 90 or 100 × 100 posts, 190 × 45 beams, 140 × 45 rafters at ~600 mm, optional battens or roof sheet |
| Stairs (NCC limits, a guide only) | Riser 115 to 190 mm, going 240 to 355 mm, `2R + G` between 550 and 700 mm; handrail ~865 mm above the nosing line; balustrade ~1 m where the fall is over 1 m |
| Balustrade gaps | No opening bigger than 125 mm |

Stair maths: total rise `H`, risers `n = ceil(H / 0.18)`, riser `r = H / n`, going `g = clamp(0.63 − 2r, 0.24, 0.355)` metres, total run `(n − 1) · g`.

## Site and setting out

- **Profiles and string lines:** timber pegs and crossbars outside each corner with strings (`palette.accent`) marking wall lines; a lovely simple model of how a build starts.
- **Survey pegs:** small boxes with a coloured top.
- **Batter boards, excavation:** a terrain with a cut platform (`16-procedural.md` terracing).
- **Site fence and gates:** mesh panels on feet (thin boxes with a wire texture or a line grid).
- **Retaining walls:** timber or concrete sleepers (200 × 75 mm, 2.0 to 2.4 m long) between steel H posts at ~2 m; drainage gravel behind.
- **Scaffold bays:** ~2.4 m long, ~1.2 m wide lifts of ~2.0 m; standards, ledgers, transoms, planks, toe boards and guardrails (tubes as cylinders, 48.3 mm diameter).
- **Portal-frame sheds:** steel columns and rafters (C or I sections) at ~3 to 6 m bays, purlins (C or Z) across, wall girts, roof sheet.

## Plan to 3D (massing)

The most useful builder recipe: take a floor plan as a list of rooms (polygons in metres) and extrude.

```js
// rooms: [{ name, points: [[x, y], …], height }]
function massing(rooms, material) {
  const group = new THREE.Group();
  for (const room of rooms) {
    const shape = new THREE.Shape(room.points.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: room.height ?? 2.4, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);                 // plan +Y (north) → world −Z
    const mesh = new THREE.Mesh(g, material.clone());
    mesh.userData.room = room.name;
    group.add(mesh);
  }
  return group;
}
```

Walls instead of solid blocks: offset each room polygon inward by the wall thickness (`ShapeUtils`-style offset, or build each wall as a box along each edge: centre at the edge midpoint, length = edge length, rotated by `atan2`), leave gaps for doors (820 mm leaves, 2040 mm high) and windows.

The same data can feed the Site App's plans: one JSON describing areas becomes a 3D view of the job (future idea; Squad Pages take no libraries, so this would be a standalone page).

## Exploded views and sequences

- Give each part a `userData.stage` (1 slab, 2 frame, 3 roof frame, 4 roof sheet, 5 cladding, 6 windows) and an `explode` direction (usually up or outward).
- A slider from 0 to 1 interpolates `position = assembled + direction * distance * ease(t)`.
- A sequence shows stages up to `s` (`visible = stage <= s`) with the newest stage animating in (drop from 0.5 m above with an `outBack` ease).
- Under reduced motion show the assembled state, with the stage buttons still working instantly.

## Materials for construction

Colours in `_lib/parts.js` are a starting point. With textures from `assets/textures/` (Poly Haven, CC0): `red-brick`, `concrete`, `plaster`, `plywood`, `timber-deck`, `corrugated-iron`, `clay-roof-tiles`, `floor-tiles`, `gravel`, `grass`, `sandstone`, `rusty-metal`. Set `repeat` to the real size of the texture sample (check its `source.json`).

Roof colours: use our own made-up names for Colorbond-like colours (e.g. "Dune grey", "Night sky"). Colorbond's colour names are trade marks: don't use them in pages.

## Accuracy checklist

1. Sizes in metres, members the right section.
2. Spacing at real centres (450, 600, 900).
3. Things sit on things: studs on the bottom plate, trusses on the top plate, sheets on battens.
4. Overlaps and gaps where real construction has them (brick veneer cavity, deck board gaps).
5. A note on the page: "Typical sizes, a guide only, not engineering."
6. No brand names or trade marks for products; generic descriptions.
