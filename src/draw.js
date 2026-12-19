/* SVG renderers. Geometric values stay in mm all the way to the root. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./geometry.js"), require("./art.js"));
  } else {
    root.CrateDraw = factory(root.Crate, root.CrateArt);
  }
})(globalThis, function (C, Art) {
  "use strict";
  const q = C.round;
  const ns = 'xmlns="http://www.w3.org/2000/svg"';
  const font = 'font-family="Segoe UI, Arial, Microsoft YaHei, sans-serif"';
  const mono = 'font-family="Consolas, Menlo, monospace"';
  const tr = (x, y) => `translate(${q(x)} ${q(y)})`;
  const esc = str => String(str).replace(/[&<>"']/g, ch =>
    ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"})[ch]);
  const mmSVG = (w, h, label, content) => `<svg ${ns} width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" ${font}><title>${esc(label)}</title>${content}</svg>`;
  const scorePath = n => n.scores.map(([x,y,u,v])=>`M${x} ${y}L${u} ${v}`).join("");
  const gluePath = n => n.tabs.map(t=>`M${t.map(p=>p.join(" ")).join("L")}Z`).join("");

  function draw(n, theme, prefix, screen, linesOnly = false) {
    const id = `${prefix}-${n.part}`;
    const s = screen ? Math.max(n.w, n.h) / 150 : 1;
    const pitch = q(s * 2.4);
    const edge = `<path d="${n.cut}"/>`;
    const scores = scorePath(n);
    const color = screen ? "#20352e" : "#111921";
    const weight = screen ? 0.36 : 0.23;
    return `<g id="${id}">
      ${linesOnly ? "" : `<defs>
        <clipPath id="${id}-outline">${edge}</clipPath>
        <pattern id="${id}-hatch" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <path d="M0 0V${pitch}" fill="none" stroke="${screen?"#af7857":"#999"}" stroke-width="${q(s*0.46)}"/>
        </pattern>
      </defs>
      <g clip-path="url(#${id}-outline)">
        <path d="${n.cut}" fill="${screen?"#fffef9":"#fff"}"/>
        ${Art.wrap(n, theme)}
        ${screen ? `<path d="${gluePath(n)}" fill="#f3e3cc"/>` : ""}
        <path d="${gluePath(n)}" fill="url(#${id}-hatch)"/>
      </g>`}
      <g fill="none" stroke-linejoin="round">
        <path id="${id}-cut" d="${n.cut}" stroke="${color}" stroke-width="${q(weight*s)}"/>
        ${!linesOnly && theme !== "plain" ? `<path d="${scores}" stroke="#fff" stroke-width="${q(s*(screen?.71:.47))}"/>` : ""}
        <path id="${id}-score" d="${scores}" stroke="${screen?"#213a4e":"#173043"}" stroke-width="${q((screen?.38:.2)*s)}" stroke-dasharray="${q(s*1.55)} ${q(s*.93)}"/>
      </g>
    </g>`;
  }

  // Display measurements are explicitly score spacings or total blank sizes,
  // never confused with the requested clear dimensions.
  function measure(length, s, transform) {
    const label = String(length), width = s * (2.65 * label.length + 2.8);
    const textFirst = length < width + 5*s;
    const offset = textFirst ? -3.1*s : 0;
    const segment = textFirst ? `M0 0H${length}` :
      `M0 0H${q((length-width)/2)}M${q((length+width)/2)} 0H${length}`;
    return `<g transform="${transform}">
      <path d="${segment}M0 ${q(-1.5*s)}V${q(s*1.5)}M${length} ${q(-1.5*s)}V${q(s*1.5)}" stroke="#64736e" stroke-width="${q(s*.24)}" fill="none"/>
      <text x="${q(length/2)}" y="${q(offset+1.38*s)}" fill="#364740" font-size="${q(s*4.3)}" font-weight="600" text-anchor="middle" ${mono}>${label}</text></g>`;
  }

  function preview(n, theme, dims = true, compact = false) {
    const s = Math.max(n.w, n.h) / (compact ? 116 : 150);
    const margin = (dims ? 14 : 4)*s, d = 8.8*s;
    const hint = Math.min(2*s, 0.2*n.e);
    const v = n.h + d + s, u = -d - s;
    const dimsSVG = `<g class="measurements">
      <path fill="none" stroke="#71817c" stroke-opacity=".7" stroke-width="${q(s*.19)}" d="M${n.e} ${-hint}V${u}M${n.b} ${-hint}V${u}
      M${n.w+hint} ${n.e}H${n.w-u}M${n.w+hint} ${n.c}H${n.w-u}
      M0 ${n.c+hint}V${v}M${n.w} ${n.c+hint}V${v}
      M${n.e-hint} 0H${u}M${n.e-hint} ${n.h}H${u}"/>
      ${measure(n.x,s,tr(n.e,-d))}
      ${measure(n.y,s,`${tr(n.w+d,n.c)} rotate(-90)`)}
      ${measure(n.w,s,tr(0,n.h+d))}
      ${measure(n.h,s,`${tr(-d,n.h)} rotate(-90)`)}
    </g>`;
    const box = [-margin,-margin,n.w+2*margin,n.h+2*margin].map(q).join(" ");
    return `<svg ${ns} viewBox="${box}" aria-hidden="true"><g class="net">${draw(n,theme,"preview",true)}</g>${dims ? dimsSVG : ""}</svg>`;
  }

  function vector(p, scope = "all", linesOnly = false) {
    const nets = C.parts(p, scope), gap = 8, guard = 2;
    const w = q(Math.max(...nets.map(n=>n.w)) + 2 * guard);
    const h = q(2*guard + (nets.length-1)*gap + nets.reduce((s,n)=>s+n.h,0));
    let y = guard;
    const body = nets.map(n=>{
      const start = y;
      y += gap + n.h;
      return `<g transform="${tr((w-n.w)/2,start)}">${draw(n,p.theme,"piece",false,linesOnly)}</g>`;
    }).join("");
    return mmSVG(w,h,`${p.title} • ${nets.map(n=>n.part).join(" + ")} • mm`,body)
      .replace(/^[ \t]+\n/gm,"") + "\n";
  }

  function plateName(page, zh) {
    return page.items.map(({net}) => net.part === "tray" ?
      (zh ? "托盘" : "Tray") : (zh ? "套盖" : "Lid")).join(" + ");
  }

  function plate(layout, index, p, zh = false, prefix = "print") {
    const page = layout.pages[index], {width:w, height:h} = layout.paper;
    const {fw,fh} = layout, {x,top} = C.margin;
    const id = `${prefix}-${index}`;
    const name = plateName(page,zh);
    const loc = page.rows*page.cols > 1 ? ` • R${page.row+1}/${page.rows} C${page.col+1}/${page.cols}` : "";
    const image = page.items.map(({net:n,left,top:t,rotate}) => {
      const turn = rotate ? ` ${tr(n.h,0)} rotate(90)` : "";
      return `<g transform="${tr(left-page.vx,t-page.vy)}${turn}">${draw(n,p.theme,id,false)}</g>`;
    }).join("");
    const marks = C.registration(layout,page).map(([u,v])=>
      `<path transform="${tr(u,v)}" d="M-2.2 0H2.2M0-2.2V2.2M1.25 0a1.25 1.25 0 1 1-2.5 0a1.25 1.25 0 1 1 2.5 0"/>`).join("");
    let ticks = "M0 0H50";
    for (let j=0; j<=50; j++) ticks += `M${j} 0V${j%10===0 ? -2.7 : j%5===0 ? -1.9 : -1}`;
    return mmSVG(w,h,`${p.title} • ${name} • ${index+1}/${layout.pages.length}`,`
      <g fill="#172730" font-size="3.6" font-weight="600">
        <text x="${x}" y="15">${name}${loc}</text>
        <text x="${w-x}" y="15" text-anchor="end">FoldCrate · ${p.paper} · 100% · ${index+1} / ${layout.pages.length}</text>
      </g>
      <g transform="${tr(x,top)}">
        <clipPath id="${id}-tile"><rect width="${fw}" height="${fh}"/></clipPath>
        <g clip-path="url(#${id}-tile)">${image}</g>
        <g fill="none" stroke="#323e43" stroke-width="0.2">
          <path d="M-3 0H-.5M0-3V-.5M${fw} -3V-.5M${fw+.5} 0h2.5M-3 ${fh}h2.5M0 ${fh+.5}v2.5M${fw} ${fh+.5}v2.5M${fw+.5} ${fh}h2.5"/>
          ${marks}
        </g>
      </g>
      <g transform="${tr(x,h-12)}" font-size="3.2" fill="#172730">
        <path d="${ticks}" fill="none" stroke="#172730" stroke-width=".22"/>
        <text x="53" y="0">50 mm</text>
        <path d="M75-1H85" stroke="#172730" stroke-width=".25" fill="none"/>
        <path d="M102-1H112" stroke="#173043" stroke-width=".22" stroke-dasharray="1.55 .93"/>
        <text x="87" y="0">${zh?"裁切":"Cut"}</text>
        <text x="114" y="0">${zh?"压痕":"Score"}</text>
        <text x="${fw}" y="0" text-anchor="end">${loc ? (zh?"重叠 10 mm":"Overlap 10 mm") : (zh?"原始尺寸":"Actual size")}</text>
      </g>
      <g transform="${tr(10,h/2+25)} rotate(-90)" fill="#172730">
        <path d="${ticks}" fill="none" stroke="#172730" stroke-width=".22"/>
        <text x="53" y="0" font-size="3.2">50 mm</text>
      </g>`);
  }

  return Object.freeze({esc, preview, vector, plate, plateName});
});
