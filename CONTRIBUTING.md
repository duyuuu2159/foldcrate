# Working on FoldCrate

Open `index.html` directly; there is no dev server. Use Node 20 or later for tests. Keep the shipped application usable with no package installation, browser storage or network connection.

1. Reproduce the issue with a small JSON file. Include the intended dimensions, paper, browser and actual result. Do not include a personal project name if the report will be public.
2. For geometry changes, add an arithmetic or invariant test under `tests/`. Check both pieces at zero and nonzero caliper. Preserve physical units and the single source of geometry for the canvas, exports and pages.
3. For interface changes, update both English and Simplified Chinese labels, keep keyboard controls usable, and check narrow screens. Avoid external fonts, trackers and runtime libraries.
4. Run `npm test` and build a new standalone copy with `node tools/inline.cjs dist/test-build.html`. If a local Chromium and `playwright-core` are available, use `node tests/browser.cjs` on both source and standalone HTML. The [README](README.md) describes the environment variables.
5. If a sample changes, regenerate the matching examples and proof screenshots from the actual application. Do not commit packages, temporary QA directories, or standalone builds.

Contributions to code and artwork must be original or compatible with this repository's [MIT license](LICENSE).
