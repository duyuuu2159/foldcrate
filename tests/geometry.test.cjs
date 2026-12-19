"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../src/geometry.js");
const box = patch => ({...C.defaults,...patch});
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, `${a} ≠ ${b}`);
const fails = (patch,code,field) => assert.throws(()=>C.validate(box(patch)),
  err=>err instanceof C.ProjectError && err.code===code && (!field || err.field===field));

test("zero caliper produces the requested inside spans",()=>{
  const n = C.net(box({stock:0}));
  assert.deepEqual([n.x,n.y,n.e,n.w,n.h],[96,60,28,152,116]);
});

test("two inside tab layers are compensated across the width only",()=>{
  const n = C.net(box({stock:1.1}));
  assert.deepEqual([n.x,n.y,n.e],[99.3,61.1,28.55]);
  assert.deepEqual(n.outside,{width:100.4,depth:62.2,height:29.1});
});

test("the lid clears the outside tray by the requested amount on four sides",()=>{
  for (const stock of [0,.01,.4,1.25,1.5]) {
    for (const gap of [0,.01,.32,1.5,4]) {
      const [tray,lid]=C.parts(box({stock,gap}));
      close((lid.inside.width-tray.outside.width)/2,gap);
      close((lid.inside.depth-tray.outside.depth)/2,gap);
      close(lid.inside.height,18);
    }
  }
});

test("one outline spans the four walls with no duplicate score segments",()=>{
  for (const n of C.parts(C.defaults)) {
    assert.match(n.cut,/^M[^M]+Z$/);
    assert.equal(new Set(n.scores.map(s=>s.join(","))).size,8);
    const lengths = n.scores.map(([x,y,u,v])=>Math.hypot(u-x,v-y));
    [n.x,n.y,n.x,n.y,n.e,n.e,n.e,n.e].forEach((len,i)=>close(lengths[i],len));
    assert.equal(n.scores.filter(([x,y,u,v])=>x!==u && y!==v).length,0);
  }
});

test("beveled glue tongues meet the four wall ends, remain in their corners",()=>{
  const p = box({tab:18});
  for (const n of C.parts(p)) {
    for (const [i,points] of n.tabs.entries()) {
      assert.equal(points.length,4);
      assert.deepEqual([...points[0],...points[3]],n.scores[4+i]);
      const [[x,y],[u,v],[a,b],[h,k]]=points;
      assert.equal(x,h);
      assert.equal(u,a);
      close(Math.abs(x-u),p.tab);
      close(v-y,k-b);
      assert.ok(y<v && v<b && b<k);
      assert.ok(points.every(([x,y])=>x>=0 && x<=n.w && y>=0 && y<=n.h));
      assert.ok(points.every(([x,y])=>(x<=n.e || x>=n.b) && (y<=n.e || y>=n.c)));
    }
  }
});

test("notches are a pair of exact inward semicircles on lid only",()=>{
  const [tray,lid] = C.parts(box({notch:11.4}));
  assert.equal(tray.r,0);
  assert.doesNotMatch(tray.cut,/A/);
  assert.equal(lid.r,5.7);
  assert.ok(lid.cut.includes("H62.5A5.7 5.7 0 0 0 73.9 0"));
  assert.ok(lid.cut.includes("H73.9A5.7 5.7 0 0 0 62.5 98.8"));
});

test("zero notch diameter removes both arcs without zero-radius instructions",()=>{
  const lid=C.net(box({notch:0}),"lid");
  assert.doesNotMatch(lid.cut,/A/);
});

test("optional lid suppresses all cap-only constraints and geometry",()=>{
  const p=box({lid:false,tab:22,drop:9,notch:70});
  assert.equal(C.parts(p).length,1);
  assert.throws(()=>C.net(p,"lid"),C.ProjectError);
  assert.throws(()=>C.parts(p,"invalid"),C.ProjectError);
});

test("project dimensions use decimal precision without hiding rounding errors",()=>{
  C.validate(box({width:37.7,depth:58.6,stock:.29,gap:.57,height:30.1}));
  fails({stock:.123},"range","stock");
  fails({width:29.26},"range","width");
  fails({notch:.05},"range","notch");
});

test("zero and maximum boundaries are inclusive for caliper and gap",()=>{
  assert.doesNotThrow(()=>C.validate(box({stock:0,gap:0})));
  assert.doesNotThrow(()=>C.validate(box({stock:1.5,gap:4})));
  fails({stock:1.51},"range","stock");
  fails({gap:-.1},"range","gap");
});

test("rejects non-finite, coerced and missing measurements",()=>{
  for (const invalid of [null,true,NaN,Infinity,-Infinity,"74",undefined]) {
    fails({width:invalid},"range","width");
  }
});

test("opposing tabs leave a 2 mm gap and cannot exceed wall height",()=>{
  fails({depth:25.9},"tabs","tab");
  C.validate(box({depth:26}));
  fails({tab:18.1},"tabs","tab");
  fails({lid:false,tab:29},"tabs","tab");
});

test("lid fascia may be flush but cannot exceed the tray",()=>{
  C.validate(box({drop:28}));
  fails({drop:28.1},"deep","drop");
});

test("notch requires material beside it and above it",()=>{
  C.validate(box({width:24,notch:16,drop:12}));
  fails({width:23.9,notch:16},"bite","notch");
  fails({notch:28.1},"bite","notch");
});

test("geometry stays within advertised blank size across 192 combinations",()=>{
  let count=0;
  for (const width of [20,98.5,260,450]) for (const depth of [20,103.3,320]) {
    for (const stock of [0,.01,.79,1.5]) for (const height of [10,28.1,78,120]) {
      const p=box({width,depth,stock,height,drop:height,tab:6,notch:10});
      for (const n of C.parts(p)) {
        close(n.w,n.x+2*n.e); close(n.h,n.y+2*n.e);
        assert.doesNotMatch(n.cut,/NaN|Infinity|undefined|[0-9]\.\d{7,}/);
        assert.ok(n.x/2-n.r>=4 && n.e-n.r>=4);
        for (const [x,y,u,v] of n.scores) {
          assert.ok([x,u].every(i=>i>=0 && i<=n.w));
          assert.ok([y,v].every(i=>i>=0 && i<=n.h));
        }
      }
      count++;
    }
  }
  assert.equal(count,192);
});
