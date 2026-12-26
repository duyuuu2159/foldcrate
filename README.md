> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/foldcrate). This repository preserves the original versions and history.

# FoldCrate

[简体中文](README.zh-CN.md) · [Print the A4 sample](examples/alpine-a4.pdf) · [Open the SVG](examples/alpine-keepsake.svg) · [How the dimensions work](docs/geometry.md) · [MIT](LICENSE)

**Start with the space you need inside a box.** FoldCrate draws a paper tray and a matching lift-off lid, then places the pieces on A4 or US Letter sheets without shrinking them. Use it for a stack of cards, a keepsake or a collection of tiny things.

![FoldCrate with the Alpine artwork, measured tray and raised lid](docs/desktop-en.png)

**Language links.** Open `foldcrate.html?lang=zh-CN` or append `?lang=en` to the editor URL to choose the initial UI language. Without a recognised value the usual default applies. The language switch stays available.

## Make your first box

Open **[index.html](index.html)** in an extracted copy of this repository, with `src/` beside it. No server, account, package installation or network connection is needed. Choose **中文** or **EN** in the header to switch languages.

1. The starter tray has **96 × 60 × 28 mm** of nominal clear space. Leave the defaults for a one-sheet trial, or enter your own inside width, depth and height. Include any room you want around the contents.
2. Enter the stock thickness, measured in mm, **not** its weight in g/m². Choose a glue-tab length. Turn **Lift-off lid** off for an open tray. With a lid, adjust the skirt depth, per-side clearance and thumb-notch diameter. A diameter of 0 removes both notches.
3. Switch **Tray / Lid** to inspect the outlines. Top and right measurements are score-to-score; left and bottom are the total flat blank. The folded view is illustrative. Select a design under **Artwork** or use **Plain** on colored paper. On narrow screens choose **Style & paper** below the canvas.
4. Choose **Print / PDF** and check the sheet preview. Select **Both**, **Tray** or **Lid**. Print to paper or use your browser's PDF destination. For a vector editor, choose **Export SVG** instead.

[Phone layout](docs/mobile-zh.png) · [Single-sheet proof](docs/print-en.png) · [Multi-sheet proof](docs/tile-proof.png)

## Print without shrinking

- Select the **same paper** in the app and in the print dialog. Use portrait orientation, **100% / Actual size**, zero margins, no headers or footers. Disable Fit, Shrink and borderless enlargement. These settings matter again when printing a saved PDF.
- **Measure both 50 mm rulers** with a physical ruler before cutting. If either is wrong or marks are clipped, stop and check the driver or try another printer. The screen zoom and **Fit** button affect only the preview.
- For a tiled part, group sheets by **Tray** or **Lid**. Arrange **R** (row) and **C** (column) from the top left. First join each row: trim only the incoming sheet’s left margin along its corner ticks. Overlap by **10 mm** and match both crosses against light. Then join rows by trimming the top margin of the incoming row. Tape the back. For an unbroken box wall, transfer the joined pattern to one larger sheet.
- **Dashed = score; solid outer edge = cut; hatching = glue.** Score all eight folds on each piece, then cut the outline. Place the artwork face down. Raise the walls with tabs, turn the tabs inward and raise the end walls around them. Glue the hatched faces inside the end walls. Square up and dry. Dry-fit the inverted lid before gluing it.

The model estimates fold position at the middle of the stock. The intended clear width is at the tabs, the tightest point. Glue thickness, grain, bend radius, printer tolerances and compression are not simulated. **Try the same stock before making a batch.** This is a craft template, not a production die, a structural rating or a guarantee of fit. Extreme proportions can distort artwork.

## Editable projects and output

| Start from | Result |
| --- | --- |
| [Alpine keepsake](examples/alpine-keepsake.json) | Illustrated pair, one A4 sheet; also supplied as [PDF](examples/alpine-a4.pdf) and [SVG](examples/alpine-keepsake.svg) |
| [Beacon cards](examples/beacon-cards.json) | Card case with two lid notches on US Letter |
| [Citrus tray](examples/citrus-tray.json) | Open tray with no lid |
| [Tiled stationery](examples/tiled-stationery.json) | Large plain set: four tray sheets and two lid sheets on A4 |

**Save** (disk icon, Ctrl/⌘ + S) downloads a small JSON project. **Open** (folder icon) loads a JSON file as one undoable edit. Ctrl/⌘ + Z undoes; Ctrl/⌘ + Shift + Z or Ctrl + Y redoes. While typing, the browser retains its native editing shortcuts. Enter or blur commits a field. Escape discards an unfinished field edit. Invalid input keeps the last valid preview and disables output.

Nothing is uploaded, cached in a database or automatically saved. Reloading discards unsaved work. The JSON stores the title, design, dimensions and paper, not history, zoom, view or language. The title is present in filenames and SVG metadata. Imports must match the versioned format and fit in **16 KiB**.

**With artwork** exports one physical-size SVG with all the print graphics except page furniture. **Lines only** exports labeled cut and score paths without decoration or hatching. [Inspect a lid example](examples/alpine-lid-lines.svg). These are **not machine instructions**: keep units in mm, verify dimensions, separate the score operation from cutting, and check how your editor handles dashes. Both modes leave a 2 mm margin and an 8 mm gap between pieces. Screen dimensions are not embedded.

## Build, test and contribute

Use Node.js 20+ from a source checkout. No install is required for unit tests or packaging.

```sh
npm test
node tools/inline.cjs dist/foldcrate.html
npm pack --ignore-scripts
```

The builder writes **a new file only**, including the MIT license. Use a fresh destination for another build. Copy that HTML alone to run the studio offline.

The optional `node tests/browser.cjs` suite needs a locally resolvable `playwright-core` and Chromium. Set `BROWSER_EXE` to the executable, `STUDIO_PATH` to the source or portable HTML (default: `index.html`), and optionally `QA_OUT` to an output directory. It disables network and storage, checks 12 viewport widths, downloads and parses SVG/JSON, exercises editing and history, and measures the page boxes and vector scale bars in Chromium-generated PDFs. The PDF check targets Chromium’s output format, not arbitrary PDFs. Mobile screenshots use a narrow Chromium viewport; physical printers, touch devices and other browser engines have not been certified.

[Geometry, project format and code map](docs/geometry.md) · [Contributing](CONTRIBUTING.md)

Code, original vector artwork and bundled examples are [MIT licensed](LICENSE).
