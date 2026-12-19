# FoldCrate geometry and project format

[English guide](../README.md) · [中文指南](../README.zh-CN.md) · [Editable project](../examples/alpine-keepsake.json)

## From inside size to flat blank

All quantities are in millimetres. Each piece is a center panel with four walls; the two walls running along the width have two beveled glue tabs each. The tabs lie **inside** the end walls after assembly. The lid repeats this construction. A thumb notch, when enabled, is a semicircle cut into each of its two tab-bearing walls.

Let `W,D,H` be the requested clear size, `t` be stock thickness and `g` be per-side lid clearance. A score is modeled at the sheet midplane. Two sides consume one thickness between opposite score centers; the two tabs consume two more at the narrowest part of the width. This gives:

| Quantity | Formula |
| --- | --- |
| Center-panel score spans | `x = W + 3t`, `y = D + t` |
| Wall score to cut edge | `e = H + t/2` |
| Maximum outside | `x + t`, `y + t`, `e + t/2` |
| Overall flat blank | `w = x + 2e`, `h = y + 2e` |
| Lid clear target | `W + 4t + 2g`, `D + 2t + 2g`, `drop` |

Apply the same formulas again to the lid's own target, not the tray score spans. Coordinates start at the top left of the blank. The center panel’s opposite corners are `(e,e)` and `(e+x,e+y)`. The four center edges plus four tab hinges are scored, never cut. Tab tips are beveled by the least of `0.26 × tab`, `0.2 × e` and `3.5`. This leaves relief beside the neighboring wall.

### Check by hand

The stock preset has `W=96`, `D=60`, `H=28`, `t=0.4`, `g=0.6` and `drop=18`.

| Piece | Target clear | Center score spans | Wall | Flat blank |
| --- | --- | --- | --- | --- |
| Tray | 96 × 60 × 28 | 97.2 × 60.4 | 28.2 | 153.6 × 116.8 |
| Lid | 98.8 × 62 × 18 | 100 × 62.4 | 18.2 | 136.4 × 98.8 |

The tray's estimated outside footprint is 97.6 × 60.8. The lid has 1.2 mm extra clearance on each axis, i.e. 0.6 mm per side. These are ideal arithmetic targets. No kerf, actual crease channel, adhesive film, humidity, compression or bend radius is modeled. Midplane compensation is a starting estimate; test one unit in the intended stock.

## Files and layout

- SVG has numeric `width` and `height` in mm and an equal-unit `viewBox`. One vector unit equals 1 mm. Bounds refer to the cut centerline; the surrounding 2 mm guard keeps its stroke inside the file. Combined files stack centered parts with 8 mm clear space. The example page is 157.6 × 227.6 mm, **not A4**.
- For a cutter use the line-only export. IDs end with `-cut` and `-score`. Each score path has eight straight subpaths; its dashed appearance is a stroke style. Choose the operations yourself. The complete illustrated SVG contains additional paths, clones of outlines in clipping definitions, and artwork that must not be sent to a cutter.
- Printed paper is portrait A4 (210 × 297) or US Letter (215.9 × 279.4). The image frame reserves 14 mm on each side, 24 mm above and 25 mm below. Registration marks and rulers use the margins. A further 3 mm is reserved at the outer edge of a completed layout.
- The planner tries both 0° and 90° placements and both stacking axes for a shared sheet, with an 8 mm gap. Otherwise it takes the lower page count for each part independently; ties keep the part upright. No general nesting optimization or scale-to-fit is attempted.
- For span `s` and printable frame extent `f`, tile count is `max(1, ceil((s + 6 − 10)/(f − 10)))`. Origin spacing is `f − 10`. The net is centered once in the full union. Every tile clips the same transformed path, including complete 10 mm overlap strips. Two marks at the midpoint of each overlap align in global coordinates. The horizontal and vertical calibration paths are each exactly 50 vector units.

## JSON v1

The UTF-8 input has exactly two top-level properties: `format: "foldcrate/1"` and `project`. The file picker enforces 16 KiB. The pure `parse` helper accepts decoded strings up to 16,384 UTF-16 units. Unknown or missing keys, nonfinite values and implicit string-to-number conversions are rejected. All fields are required, including the saved settings for a disabled lid.

| Project field | Allowed values |
| --- | --- |
| `title` | Nonblank, at most 54 UTF-16 units; control characters, isolated surrogates and bidi overrides excluded |
| `width`, `depth`, `height` | 20–450, 20–320, 10–120 respectively, steps of 0.1 |
| `stock`, `gap` | 0–1.5 and 0–4, steps of 0.01 |
| `tab`, `drop`, `notch` | 3–40, 8–120, 0–100 respectively, steps of 0.1 |
| `lid` | Boolean |
| `theme` | `summit` (Alpine), `tides` (Beacon), `citrus`, `plain` |
| `paper` | `A4` or `Letter` |

A tab must fit the tray wall and leave at least 2 mm between opposing tabs (`tab ≤ depth/2 − 1`). With the lid enabled, `tab ≤ drop ≤ height` and `notch ≤ min(width − 8, 2 × (drop − 4))`. This reserves 4 mm beside and above a notch. A zero diameter disables the arcs.

## Node example

```js
const fs = require("node:fs");
const C = require("./src/geometry.js");
const Draw = require("./src/draw.js");

const p = C.parse(fs.readFileSync("examples/beacon-cards.json", "utf8"));
const lid = C.net(p, "lid");
console.log(lid.w, lid.h, C.plan(p).pages.length);
const svg = Draw.vector(p, "lid", true); // true = only cut and score
fs.writeFileSync("new-lid.svg", svg, {flag: "wx"});
```

`src/geometry.js` owns validation, dimensions, history and pagination. `src/art.js` draws the original motifs and folded illustrations. `src/draw.js` renders the preview, SVG exports and print sheets. `src/app.js` binds the offline interface; `tools/inline.cjs` joins the same sources without transpilation.
