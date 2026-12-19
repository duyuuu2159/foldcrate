/* All lengths are millimetres. This module has no browser dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Crate = api;
})(globalThis, function () {
  "use strict";

  const schema = "foldcrate/1";
  const themes = Object.freeze(["summit", "tides", "citrus", "plain"]);
  const defaults = Object.freeze({
    title: "Keepsake box", width: 96, depth: 60, height: 28, stock: 0.4,
    tab: 12, lid: true, drop: 18, gap: 0.6, notch: 16,
    theme: "summit", paper: "A4"
  });
  const presets = Object.freeze({
    keepsake: defaults,
    cards: Object.freeze({...defaults, width: 92, depth: 56, height: 20,
      tab: 9, drop: 14, notch: 12, theme: "tides"}),
    trinket: Object.freeze({...defaults, width: 54, depth: 54, height: 34,
      tab: 14, drop: 20, notch: 14, theme: "citrus"}),
    stationery: Object.freeze({...defaults, width: 224, depth: 162, height: 42,
      tab: 16, drop: 24, notch: 20, theme: "plain"})
  });
  // [min, max, resolution]; do not silently clamp a project on import.
  const ranges = Object.freeze({
    width: [20, 450, 0.1], depth: [20, 320, 0.1], height: [10, 120, 0.1],
    stock: [0, 1.5, 0.01], tab: [3, 40, 0.1], drop: [8, 120, 0.1],
    gap: [0, 4, 0.01], notch: [0, 100, 0.1]
  });
  Object.values(ranges).forEach(Object.freeze);
  const papers = Object.freeze({
    A4: Object.freeze({width: 210, height: 297}),
    Letter: Object.freeze({width: 215.9, height: 279.4})
  });
  const round = x => Math.round(x * 1e6) / 1e6;
  const epsilon = 1e-7;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const exact = (obj, keys) => obj !== null && typeof obj === "object" &&
    !Array.isArray(obj) && Object.keys(obj).length === keys.length && keys.every(k => own(obj, k));

  class ProjectError extends Error {
    constructor(code, field, limit) {
      super([code, field, limit].filter(v => v !== undefined).join(": "));
      this.code = code;
      this.field = field;
      this.limit = limit;
    }
  }

  function validate(p) {
    if (!exact(p, Object.keys(defaults))) throw new ProjectError("shape");
    if (typeof p.title !== "string" || p.title.length > 54 || !p.title.trim() ||
        /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff\ufffe\uffff]/u.test(p.title)) {
      throw new ProjectError("name", "title");
    }
    if (typeof p.lid !== "boolean" || !themes.includes(p.theme) ||
        typeof p.paper !== "string" || !own(papers, p.paper)) throw new ProjectError("shape");
    for (const [k, [lo, hi, step]] of Object.entries(ranges)) {
      const n = p[k];
      if (!Number.isFinite(n) || n < lo || n > hi ||
          Math.abs(n / step - Math.round(n / step)) > epsilon) {
        throw new ProjectError("range", k);
      }
    }
    if (p.lid && p.drop > p.height) throw new ProjectError("deep", "drop", p.height);
    // Opposing tabs need a 2 mm channel, and the flat tabs must fit the corners.
    const maxTab = Math.floor((Math.min(p.height, p.lid ? p.drop : Infinity,
      p.depth / 2 - 1) + epsilon) * 10) / 10;
    if (p.tab > maxTab) throw new ProjectError("tabs", "tab", maxTab);
    const maxNotch = round(Math.min(p.width - 8, 2 * (p.drop - 4)));
    if (p.lid && p.notch > maxNotch) throw new ProjectError("bite", "notch", maxNotch);
    return p;
  }

  function serialize(p) {
    validate(p);
    const project = Object.fromEntries(Object.keys(defaults).map(k => [k, p[k]]));
    return JSON.stringify({format: schema, project}, null, 2) + "\n";
  }
  function parse(raw) {
    if (typeof raw !== "string" || raw.length > 16384) throw new ProjectError("shape");
    let file;
    try { file = JSON.parse(raw.replace(/^\uFEFF/, "")); }
    catch { throw new ProjectError("shape"); }
    if (!exact(file, ["format", "project"]) || file.format !== schema) throw new ProjectError("shape");
    return {...validate(file.project)};
  }

  // x,y = floor panel spans between scores; e = rim-to-score distance.
  // Tabs from the two long walls go INSIDE the end walls. Their two extra
  // layers are allowed for at the narrowest point, not at the middle.
  function net(p, part = "tray") {
    validate(p);
    if (part !== "tray" && !(p.lid && part === "lid")) throw new ProjectError("part");
    const cap = part === "lid", t = p.stock;
    const inside = {
      width: round(p.width + (cap ? 4 * t + 2 * p.gap : 0)),
      depth: round(p.depth + (cap ? 2 * t + 2 * p.gap : 0)),
      height: cap ? p.drop : p.height
    };
    const x = round(inside.width + 3 * t), y = round(inside.depth + t);
    const e = round(inside.height + t / 2), a = p.tab;
    const w = round(x + 2 * e), h = round(y + 2 * e);
    const b = round(e + x), c = round(e + y);
    const r = cap ? round(p.notch / 2) : 0, mid = round(w / 2);
    const bevel = round(Math.min(a * 0.26, e * 0.2, 3.5));
    const tab = (u, v, dir) => [
      [u, v], [round(u + dir * a), round(v + bevel)],
      [round(u + dir * a), round(v + e - bevel)], [u, round(v + e)]
    ];
    const tabs = [tab(e, 0, -1), tab(b, 0, 1), tab(b, c, 1), tab(e, c, -1)];
    const arc = (yy, dir) => r ? `H${round(mid - dir * r)}A${r} ${r} 0 0 0 ${round(mid + dir * r)} ${yy}` : "";
    const edges = (i, reverse) => (reverse ? [...tabs[i]].reverse() : tabs[i])
      .map(([u, v]) => `L${u} ${v}`).join("");
    const cut = `M${e} 0${arc(0, 1)}${edges(1)}H${w}V${c}${edges(2)}` +
      `${arc(h, -1)}${edges(3, true)}H0V${e}${edges(0, true)}Z`;
    const scores = [
      [e, e, b, e], [b, e, b, c], [b, c, e, c], [e, c, e, e],
      ...tabs.map(t => [...t[0], ...t[3]])
    ];
    return {part, inside, outside: {width: round(x + t), depth: round(y + t),
      height: round(e + t / 2)}, x, y, e, w, h, b, c, r, tabs, cut, scores};
  }

  function parts(p, scope = "all") {
    validate(p);
    if (scope === "all") return p.lid ? [net(p), net(p, "lid")] : [net(p)];
    return [net(p, scope)];
  }

  const margin = Object.freeze({x: 14, top: 24, bottom: 25, overlap: 10, guard: 3});
  const oriented = (n, rotate) => ({net: n, rotate, width: rotate ? n.h : n.w,
    height: rotate ? n.w : n.h});
  const locate = (item, x, y) => ({...item, left: round(x), top: round(y)});
  const count = (span, size) => Math.max(1,
    Math.ceil((span + 2 * margin.guard - margin.overlap - epsilon) / (size - margin.overlap)));

  // One common coordinate system for all copies of a tiled net. Neighboring
  // viewports overlap by exactly 10 mm; never scale to fit a printer page.
  function plan(p, scope = "all") {
    const nets = parts(p, scope), paper = papers[p.paper];
    const fw = round(paper.width - 2 * margin.x);
    const fh = round(paper.height - margin.top - margin.bottom);
    const pages = [];
    const output = {paper, fw, fh, pages};
    if (nets.length === 2) {
      // Prefer upright, top-to-bottom. Try all 90° rotations and both axes.
      for (const [ra, rb] of [[false,false], [false,true], [true,false], [true,true]]) {
        const a = oriented(nets[0], ra), b = oriented(nets[1], rb);
        for (const stack of [true, false]) {
          const gap = 8;
          const width = stack ? Math.max(a.width, b.width) : a.width + gap + b.width;
          const height = stack ? a.height + gap + b.height : Math.max(a.height, b.height);
          if (width > fw - 2 * margin.guard + epsilon || height > fh - 2 * margin.guard + epsilon) continue;
          const items = [a,b].map((item, i) => locate(item,
            (fw - (stack ? item.width : width)) / 2 + (!stack && i ? a.width + gap : 0),
            (fh - (stack ? height : item.height)) / 2 + (stack && i ? a.height + gap : 0)));
          pages.push({items, row: 0, col: 0, rows: 1, cols: 1, vx: 0, vy: 0});
          return output;
        }
      }
    }
    for (const n of nets) {
      const candidates = [false, true].map(rot => {
        const item = oriented(n, rot);
        const cols = count(item.width, fw), rows = count(item.height, fh);
        return {item, cols, rows, total: cols * rows};
      });
      const {item, cols, rows} = candidates.sort((a, b) => a.total - b.total)[0];
      const dx = fw - margin.overlap, dy = fh - margin.overlap;
      const place = locate(item, (fw + (cols - 1) * dx - item.width) / 2,
        (fh + (rows - 1) * dy - item.height) / 2);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          pages.push({items: [place], row, col, rows, cols, vx: round(col * dx), vy: round(row * dy)});
        }
      }
    }
    return output;
  }

  // Each pair of neighboring sheets has two crosses at identical physical
  // positions in net space. They sit outside the clipping viewport.
  function registration(layout, page) {
    const marks = [], d = margin.overlap / 2;
    const column = x => marks.push([x, -3], [x, layout.fh + 3]);
    const row = y => marks.push([-3, y], [layout.fw + 3, y]);
    if (page.col > 0) column(d);
    if (page.col + 1 < page.cols) column(layout.fw - d);
    if (page.row > 0) row(d);
    if (page.row + 1 < page.rows) row(layout.fh - d);
    return marks.map(xy => xy.map(round));
  }

  function history(initial = defaults, max = 80) {
    let current = Object.freeze({...validate(initial)});
    const back = [], ahead = [];
    function move(from, to) {
      if (from.length) { to.push(current); current = from.pop(); }
      return current;
    }
    return {
      get current() { return current; },
      get canUndo() { return !!back.length; },
      get canRedo() { return !!ahead.length; },
      commit(next) {
        validate(next);
        if (Object.keys(current).some(k => current[k] !== next[k])) {
          back.push(current);
          if (back.length > max) back.shift();
          ahead.length = 0;
          current = Object.freeze({...next});
        }
        return current;
      },
      undo: () => move(back, ahead), redo: () => move(ahead, back)
    };
  }

  return Object.freeze({schema, themes, defaults, presets, ranges, papers, margin, round,
    ProjectError, validate, serialize, parse, net, parts, plan, registration, history});
});
