"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const C = require("../src/geometry.js");
const A = require("../src/art.js");
const D = require("../src/draw.js");
const box = patch=>({...C.defaults,...patch});
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);
const ids = raw=>[...raw.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);

test("A4 and Letter frames reserve printer margins and unobstructed captions",()=>{
  const a=C.plan(C.defaults), l=C.plan(box({paper:"Letter"}));
  assert.deepEqual([a.paper.width,a.paper.height,a.fw,a.fh],[210,297,182,248]);
  assert.deepEqual([l.paper.width,l.paper.height,l.fw,l.fh],[215.9,279.4,187.9,230.4]);
});

test("default tray and lid share one true-scale sheet without collision",()=>{
  for (const paper of Object.keys(C.papers)) {
    const {pages,fw,fh}=C.plan(box({paper}));
    assert.equal(pages.length,1);
    const [a,b]=pages[0].items;
    assert.equal(a.net.part,"tray");
    assert.equal(b.net.part,"lid");
    close(b.top-(a.top+a.height),8);
    for(const item of [a,b]) {
      assert.ok(item.left>=3 && item.left+item.width<=fw-3);
      assert.ok(item.top>=3 && item.top+item.height<=fh-3);
      close(item.net.w*item.net.h,item.width*item.height);
    }
  }
});

test("90-degree placement saves a page when portrait would tile",()=>{
  const p=box({width:160,depth:45,lid:false});
  const {pages}=C.plan(p);
  assert.equal(pages.length,1);
  const [item]=pages[0].items;
  assert.equal(item.rotate,true);
  close(item.width,item.net.h); close(item.height,item.net.w);
  assert.match(D.plate(C.plan(p),0,p),/rotate\(90\)/);
});

test("the guard threshold does not crop a blank at the limit",()=>{
  const p=box({width:156,depth:222,height:10,lid:false,stock:0,tab:8});
  const exact=C.plan(p);
  assert.equal(exact.pages.length,1);
  assert.deepEqual([exact.pages[0].items[0].left,exact.pages[0].items[0].top],[3,3]);
  assert.ok(C.plan({...p,width:156.1}).pages.length>1);
});

test("two parts fall back to separate full sheets when they cannot share",()=>{
  const p=box({width:112,depth:104,height:30,drop:26});
  const l=C.plan(p);
  assert.deepEqual(l.pages.map(g=>g.items[0].net.part),["tray","lid"]);
  assert.equal(C.plan(p,"lid").pages[0].items[0].net.part,"lid");
  assert.equal(C.plan(p,"tray").pages.length,1);
});

test("all rows and columns in the sample are present in reading order",()=>{
  const {pages}=C.plan(C.presets.stationery);
  assert.deepEqual(pages.map(g=>[g.items[0].net.part,g.row,g.col]),[
    ["tray",0,0],["tray",0,1],["tray",1,0],["tray",1,1],["lid",0,0],["lid",0,1]
  ]);
});

test("every tiled neighbor sees two matching registration crosses in global coordinates",()=>{
  const p=box({width:450,depth:320,height:120,stock:1.5,drop:120});
  for (const paper of ["A4","Letter"]) {
    const layout=C.plan({...p,paper});
    const {fw,fh,pages}=layout;
    const globalMarks=g=>C.registration(layout,g).map(([x,y])=>[C.round(g.vx+x),C.round(g.vy+y)]);
    const includes=(all,[x,y])=>all.some(([u,v])=>x===u && y===v);
    for (const g of pages) {
      const a=globalMarks(g);
      for (const [dc,dr] of [[1,0],[0,1]]) {
        const neighbor=pages.find(b=>b.items[0].net.part===g.items[0].net.part &&
          b.col===g.col+dc && b.row===g.row+dr);
        if (!neighbor) continue;
        close(neighbor.vx-g.vx,dc*(fw-10)); close(neighbor.vy-g.vy,dr*(fh-10));
        assert.equal(globalMarks(neighbor).filter(point=>includes(a,point)).length,2);
      }
      for (const [x,y] of C.registration(layout,g)) {
        assert.ok(x<0 || y<0 || x>fw || y>fh);
      }
    }
  }
});

test("tile union covers every blank without clipping and has no empty edge tile",()=>{
  for (const paper of ["A4","Letter"]) for (const width of [24,112,171,250,315,450]) {
    for (const depth of [40,95,213,320]) for (const height of [28,61.5,120]) {
      const p=box({paper,width,depth,height,drop:height,stock:.65});
      const {pages,fw,fh}=C.plan(p);
      for (const page of pages) for (const item of page.items) {
        const right=item.left+item.width, bottom=item.top+item.height;
        assert.ok(right>page.vx && item.left<page.vx+fw);
        assert.ok(bottom>page.vy && item.top<page.vy+fh);
        assert.ok(item.left>=3 && item.top>=3);
        assert.ok(right<=fw+(page.cols-1)*(fw-10)-3+1e-6);
        assert.ok(bottom<=fh+(page.rows-1)*(fh-10)-3+1e-6);
        close(item.width*item.height,item.net.w*item.net.h);
      }
    }
  }
});

test("standalone SVG uses millimetres, one viewBox unit per mm and 2 mm margins",()=>{
  const p=C.defaults;
  const one=D.vector(p,"tray");
  assert.match(one,/width="157\.6mm" height="120\.8mm" viewBox="0 0 157\.6 120\.8"/);
  assert.match(one,/<g transform="translate\(2 2\)">/);
  const pair=D.vector(p);
  assert.match(pair,/width="157\.6mm" height="227\.6mm" viewBox="0 0 157\.6 227\.6"/);
  assert.match(pair,/<g transform="translate\(10\.6 126\.8\)">/);
});

test("line-only export contains just two labeled operations per piece",()=>{
  const raw=D.vector(C.defaults,"all",true);
  assert.equal((raw.match(/<path /g)||[]).length,4);
  for (const n of C.parts(C.defaults)) {
    assert.ok(raw.includes(`id="piece-${n.part}-cut" d="${n.cut}"`));
    assert.ok(raw.includes(`id="piece-${n.part}-score"`));
  }
  assert.doesNotMatch(raw,/pattern|clipPath|filter|<text|image/);
});

test("theme changes artwork only, never piercing or scoring paths",()=>{
  const clean=D.vector(C.defaults,"lid",true);
  const full=new Set();
  for (const theme of C.themes) {
    const p=box({theme});
    assert.equal(D.vector(p,"lid",true),clean);
    const raw=D.vector(p);
    full.add(raw);
    assert.doesNotMatch(raw,/NaN|Infinity|undefined|<script|href=|<image/i);
    assert.equal(new Set(ids(raw)).size,ids(raw).length);
  }
  assert.equal(full.size,4);
});

test("illustrations for all proportions contain finite transforms",()=>{
  for (const theme of C.themes) for (const [width,depth] of [[20,320],[450,26],[96,60]]) {
    const [tray,lid] = C.parts(box({theme,width,depth,notch:10}));
    for (const lift of [true,false]) {
      const model = A.folded(tray,lid,theme,lift);
      assert.match(model,/<svg /);
      assert.doesNotMatch(model,/NaN|Infinity|undefined|<script/);
    }
    for (const n of [tray,lid]) {
      assert.equal((D.preview(n,theme).match(/<text\b/g)||[]).length,4);
      assert.doesNotMatch(D.preview(n,theme,false),/<text\b/);
    }
  }
});

test("unsafe title markup is escaped inside both plate and vector SVG titles",()=>{
  const p=box({title:'<x onload="X()"> & \' >'});
  for (const xml of [D.vector(p),D.plate(C.plan(p),0,p)]) {
    assert.ok(xml.includes("&lt;x onload=&quot;X()&quot;&gt; &amp; &apos; &gt;"));
    assert.doesNotMatch(xml,/<x onload/);
  }
});

test("paginated SVGs include physical rulers, page count and isolated clip references",()=>{
  const p=C.presets.stationery,layout=C.plan(p);
  const pages=layout.pages.map((_,i)=>D.plate(layout,i,p,false));
  const keys=ids(pages.join(""));
  assert.equal(keys.length,new Set(keys).size);
  pages.forEach((raw,i)=>{
    assert.match(raw,/width="210mm" height="297mm" viewBox="0 0 210 297"/);
    assert.match(raw,/M0 0H50M0 0V-2\.7/);
    assert.match(raw,/M50 0V-2\.7/);
    assert.equal((raw.match(/>50 mm</g)||[]).length,2);
    assert.match(raw,/translate\(10 173\.5\) rotate\(-90\)/);
    assert.match(raw,/Overlap 10 mm/);
    assert.ok(raw.includes(`${i+1} / 6`));
    assert.ok(raw.includes(`url(#print-${i}-tile)`));
    for (const [,id] of raw.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(raw).includes(id));
  });
});
