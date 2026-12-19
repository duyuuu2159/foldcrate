/* Original cut-paper illustrations in local coordinates; no fonts or bitmaps. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CrateArt = api;
})(globalThis, function () {
  "use strict";
  const repeat = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join("");
  const q = n => +n.toFixed(5);
  const put = (x, y, angle, value) => `<g transform="translate(${q(x)} ${q(y)}) rotate(${angle})">${value}</g>`;
  const rect = (w,h,fill) => `<rect width="${w}" height="${h}" fill="${fill}"/>`;
  const path = (d,fill) => `<path d="${d}" fill="${fill}"/>`;
  const sun = (x,y,r,ratio,col) => `<ellipse cx="${x}" cy="${y}" rx="${q(r / Math.max(ratio, 1))}" ry="${q(r * Math.min(ratio, 1))}" fill="${col}"/>`;
  const tree = (x,y,h,c) => `<path transform="translate(${x} ${y}) scale(${q(h / 100)})" fill="${c}" d="M-3 0H3L4-12H22L11-32H17L8-51H13L5-70H9L0-100L-9-70H-5L-13-51H-8L-17-32H-11L-22-12H-4Z"/>`;
  const birds = `<path d="M0 0q5-1 8 3q2-6 7-6M25-9q4-1 7 3q3-5 7-5M31 9q3-1 5 2q2-4 5-4" fill="none" stroke="#1b383b" stroke-width="2" stroke-linecap="round"/>`;

  function summit(ratio) {
    return rect(320,200,"#f8e6bd") +
      sun(227,65,41,ratio,"#f26b47") +
      path("M0 32H54Q60 22 70 28Q76 18 89 24Q97 22 103 31H126L128 34H0ZM186 52H240Q248 40 259 48Q273 36 286 50H320V55H186ZM0 55H36Q43 48 52 54H77V57H0Z","#fff7dc") +
      put(128,36,-8,birds) +
      path("M0 103L33 69L65 89L116 48L164 85L207 74L227 83L270 61L300 78L320 68V200H0Z","#f2aa57") +
      path("M0 118L54 81L78 95L136 49L155 65L165 63L199 97L218 93L244 107L290 85L320 100V200H0Z","#589a92") +
      path("M136 49L155 65L165 63L199 97L184 106L169 93L158 95L149 78L131 72L103 90Z","#23646a") +
      path("M91 85L136 49L155 65L165 63L184 82L164 73L159 79L139 64L133 75L126 70L112 78L115 71Z","#fff6d8") +
      path("M0 96L27 90L72 106L103 121L142 112L167 119L216 105L253 116L293 100L320 110V200H0Z","#347c78") +
      path("M0 109L39 108L108 131L134 129L172 136L217 126L260 115L291 101L320 96V200H0Z","#225357") +
      path("M0 137H320V200H0Z","#8fc5ae") +
      path("M46 141H218L133 144H80ZM223 150H296L273 152H215ZM122 158H178L172 160H96ZM191 144H206L220 146H189ZM124 181H179L121 183H92Z","#fae3aa") +
      path("M0 114Q45 141 117 151Q61 154 103 166Q125 172 202 171Q81 187 107 200H0ZM320 115Q289 133 232 146Q306 148 267 157Q197 167 237 178L163 200H320Z","#23645d") +
      repeat(14,i => tree(3+i*6,151-(14-i)*0.75,16+(i*11)%25,"#23645d")) +
      repeat(12,i => tree(257+i*6,146-i,14+i*7%21,"#23645d")) +
      path("M0 134L51 169L112 184L132 200H0ZM320 133L286 154L243 171L197 187L185 200H320Z","#123e41") +
      repeat(11,i => tree(4+i*8,159+i*3,[78,41,70,43,65,49,82,41,37,48,31][i],"#123e41")) +
      repeat(11,i => tree(236+i*8,187-i*3,[26,43,38,58,77,39,66,79,47,63,94][i],"#123e41"));
  }

  function tides(ratio) {
    return rect(320,200,"#25365d") + sun(110,74,55,ratio,"#ffcf94") +
      path("M0 70L36 66L61 69H86L96 71H0ZM46 85H120L144 89H22ZM164 60H219L246 62H171Z","#e58984") +
      [[22,16],[48,37],[72,15],[171,18],[188,41],[256,23],[286,50],[308,28],
        [19,53],[205,12],[144,10],[277,8],[239,47],[223,18],[31,80],[178,75]]
        .map(([x,y],i)=>put(x,y,i%2?14:0,path("M0-3L.7-.7L3 0L.7.7L0 3L-.7.7L-3 0L-.7-.7Z","#ffedcd"))).join("") +
      path("M145 113L220 54L233 66L247 50L292 83L309 70L320 77V200H0V116Z","#624f83") +
      path("M0 113L52 90L85 108L160 116L210 88L224 94L283 73L320 90V200H0Z","#9e628a") +
      path("M0 98L45 111L89 120L145 125L175 124L211 111L276 109L320 97V200H0Z","#e58984") +
      path("M0 120H320V200H0Z","#39658e") +
      path("M46 125H221L197 128H96ZM125 132H186L126 135H74ZM87 142H147L116 145H52ZM71 155H100L130 158H97Z","#ffc18a") +
      path("M187 111L205 100L241 98L275 106L320 110V143L239 127L213 123L166 125Z","#203452") +
      path("M212 36H226L232 103H204Z","#ffe3b2") +
      path("M211 50H227L228 63H209ZM207 79H230L231 91H205ZM205 35L219 24L233 35Z","#e87561") +
      path("M210 37H228V47H210ZM205 47H233V50H205ZM216 93H222V103H216Z","#203452") +
      path("M213 39H225V45H213ZM211 40L153 31V52Z","#ffc579") +
      repeat(4,i => `<path transform="translate(${i%2?-20:0} ${i*17})" fill="${["#244873","#538eae","#2a4768","#122d52"][i]}" d="M0 143Q40 122 80 143T160 143T240 143T320 143T400 143V220H0Z"/>`);
  }

  const orange = (x,y,s,a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
    <circle r="38" fill="#ed6e36"/><circle r="32" fill="#ffe1a1"/>
    ${repeat(8, i=>put(0,0,45*i,path("M2-4L2-28Q11-29 19-21L3-3Z",i%2?"#f19828":"#f6b139")))}
    <path d="M0-35Q-5-57-40-54Q-36-31 0-35ZM0-35Q24-26 39-48Q12-59 0-35Z" fill="#256450"/>
    <path d="M0-35L28-46M-1-36L-27-48" stroke="#bcd195" stroke-width="1.7"/></g>`;
  function citrus(w,h,wall) {
    // Adapt the repeat to each panel instead of stretching round fruit.
    const pitch = Math.min(w,h) * (wall ? 0.86 : 0.45);
    const cols = Math.min(14,Math.round(w/pitch)), rows = Math.min(14,Math.round(h/pitch));
    const scale = 90/Math.min(w/cols,h/rows), W = q(w*scale), H = q(h*scale);
    const pattern = repeat(rows,row=>repeat(cols,col=>{
      const odd = (row+col)%2;
      const x = q((col+.5)*W/cols), y = q((row+.5)*H/rows);
      return put(x-39,y-31,odd?-28:120,
        path("M0 0Q-22-4-10-25Q8-17 0 0M0 0Q11-14 23 0Q11 18 0 0","#88ae76")) +
        orange(x,y+(odd?-5:5),odd ? .91 : 1,odd?153+col%3*13:-23+row%3*9);
    }));
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" overflow="hidden" stroke="none">${rect(W,H,"#fff1c8")}${pattern}</svg>`;
  }

  function border(theme, ratio) {
    if (theme === "summit") {
      return rect(320,100,"#f8e6bd") + sun(214,49,23,ratio,"#f26b47") +
        path("M0 65L29 37L61 55L102 32L148 65L192 40L218 56L256 32L296 52L320 41V100H0Z","#e9ac60") +
        path("M0 61L45 46L78 53L131 24L185 62L218 52L244 64L295 46L320 52V100H0Z","#59968c") +
        path("M93 45L131 24L155 41L139 37L129 40L120 37L103 45Z","#fff4d1") +
        path("M0 57L48 68L83 62L153 78L186 65L221 64L281 49L320 62V100H0Z","#286464") +
        path("M0 74L82 81L146 94L232 72L266 77L320 65V100H0Z","#153f42") +
        repeat(17,i => tree(3+i*6,78+i*0.8,11+i*17%34,"#153f42")) +
        repeat(14,i => tree(221+i*8,83-i*0.8,13+i*19%26,"#153f42"));
    }
    if (theme === "tides") {
      return rect(320,100,"#283a63")+sun(116,44,28,ratio,"#ffc88c")+
        repeat(5,i=>`<path transform="translate(${i%2?-36:0} ${i*12})" fill="${["#bf6e86","#f59b83","#32517c","#528db1","#1e3455"][i]}" d="M0 49Q40 28 80 49T160 49T240 49T320 49T400 49V100H0Z"/>`);
    }
    return "";
  }

  // Local clipping keeps every motif inside its own physical panel.
  function face(theme, w, h, wall = false) {
    if (theme === "plain") return "";
    if (theme === "citrus") return citrus(w,h,wall);
    const vh = wall ? 100 : 200;
    const ratio = w / h / (320 / vh);
    const art = wall ? border(theme, ratio) :
      theme === "summit" ? summit(ratio) : tides(ratio);
    return `<svg width="${w}" height="${h}" viewBox="0 0 320 ${vh}" preserveAspectRatio="none" overflow="hidden" stroke="none">${art}</svg>`;
  }

  function wrap(n, theme) {
    if (theme === "plain") return "";
    const front = face(theme, n.x, n.e, true), side = face(theme, n.y, n.e, true);
    const top = put(n.e, n.e, 0, face(theme, n.x, n.y));
    if (n.part === "lid") return top +
      put(n.e, n.c, 0, front) + put(n.b, n.e, 180, front) +
      put(n.b, n.c, -90, side) + put(n.e, n.e, 90, side);
    return top +
      put(n.e, 0, 0, front) + put(n.b, n.h, 180, front) +
      put(n.w, n.e, 90, side) + put(0, n.c, -90, side);
  }

  function folded(tray, lid, theme, lifted, id = "model") {
    const F = [0.9, 0.34], R = [-0.74, 0.46];
    const project = (x, y, z) => [q(F[0]*x + R[0]*y), q(F[1]*x + R[1]*y + z)];
    const polygon = (points, color) => `<polygon points="${points.map(x => x.join(",")).join(" ")}" fill="${color}"/>`;
    const affine = (a,b,offset,body) => `<g transform="matrix(${[...a,...b,...offset].join(" ")})">${body}</g>`;
    const v = [0,1];
    const W = lid ? lid.x : tray.x, D = lid ? lid.y : tray.y;
    const gap = lifted && lid ? lid.e + (W+D)*0.29 : 0;
    const width = W*F[0] - D*R[0], height = W*F[1]+D*R[1]+tray.e+gap;
    const pad = 0.04 * Math.max(width,height);
    const outline = Math.min(width,height) / 280;
    function component(n, z, isLid) {
      const {x,y,e,r} = n;
      const at = (u, t, k = 0) => project(u+(W-x)/2,t+(D-y)/2,z+k);
      const rim = [at(0,0),at(x,0),at(x,y),at(0,y)];
      const white = "#fffdf2";
      const top = isLid ?
        affine(F,R,rim[0],rect(x,y,white)+face(theme,x,y)+rect(x,y,"none")) :
        `<clipPath id="${id}-floor">${polygon(rim,"#fff")}</clipPath><g clip-path="url(#${id}-floor)">` + polygon(rim,"#f4eedc") +
        polygon([rim[0],rim[1],at(x,0,e),at(0,0,e)],"#d2ccbb") +
        polygon([rim[0],rim[3],at(0,y,e),at(0,0,e)],"#e8e1cd") +
        "</g>" + polygon(rim,"none");
      const d = `M0 0H${x}V${e}` +
        (r ? `H${q(x/2+r)}A${r} ${r} 0 0 0 ${q(x/2-r)} ${e}` : "") + "H0Z";
      const front = affine(F,v,rim[3],
        `<clipPath id="${id}-rim-${n.part}"><path d="${d}"/></clipPath>`+
        `<g clip-path="url(#${id}-rim-${n.part})" stroke="none">${rect(x,e,white)+face(theme,x,e,true)+rect(x,e,"#36261112")}</g>`+path(d,"none"));
      const right = affine([0.74,-0.46],v,rim[2],
        rect(y,e,white)+face(theme,y,e,true)+rect(y,e,"#19252a3b"));
      return `<g stroke="#293b38" stroke-width="${q(outline)}" stroke-linejoin="round">${top+front+right}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${q(R[0]*D-pad)} ${q(-pad)} ${q(width+2*pad)} ${q(height+2*pad)}" aria-hidden="true">
      ${polygon([[0,0],[tray.x,0],[tray.x,tray.y],[0,tray.y]].map(([x,y])=>project(x+pad*.65,y+pad*.08,tray.e+gap+pad*.22)),"#2439311f")}
      ${component(tray,gap,false)}${lid ? component(lid,0,true) : ""}</svg>`;
  }
  return Object.freeze({face, wrap, folded});
});
