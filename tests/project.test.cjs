"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {spawnSync} = require("node:child_process");
const C = require("../src/geometry.js");
const D = require("../src/draw.js");
const root = path.resolve(__dirname,"..");
const patch = changes=>({...C.defaults,...changes});

test("v1 Unicode round trip is deterministic and accepts a UTF-8 BOM",()=>{
  const p=patch({title:"盒子 & cartes 📦",gap:.43,stock:.85,paper:"Letter"});
  const raw=C.serialize(p);
  assert.deepEqual(C.parse("\ufeff"+raw),p);
  assert.equal(raw,C.serialize(C.parse(raw)));
  assert.equal(JSON.parse(raw).format,"foldcrate/1");
});

test("unknown, incomplete, oversized or foreign project envelopes are rejected",()=>{
  const missing=patch({}); delete missing.tab;
  const data=C.serialize(C.defaults);
  for (const input of ["","{","[]","null"," ".repeat(16500)+data,
    data.replace("foldcrate/1","foldcrate/2"),data.replace('{\n','{"extra":1,\n'),
    JSON.stringify({format:C.schema,project:missing}),JSON.stringify(C.defaults)]) {
    assert.throws(()=>C.parse(input),C.ProjectError);
  }
});

test("fixed keys and enum values exclude unrecognized themes, paper and prototype keys",()=>{
  for (const changes of [{theme:"light"},{paper:"__proto__"},{paper:["A4"]},{lid:"yes"},{toString:1}]) {
    assert.throws(()=>C.serialize(patch(changes)),C.ProjectError);
  }
  assert.throws(()=>C.parse(C.serialize(C.defaults).replace('"title"', '"__proto__": {}, "title"')),C.ProjectError);
});

test("non-XML strings, direction overrides and unnamed projects cannot become titles",()=>{
  for (const title of ["","  ","\u0000","X\nY","box\u202ejson","\ud800","\ufffe",false,"X".repeat(55)]) {
    assert.throws(()=>C.validate(patch({title})),err=>err.code==="name");
  }
});

test("inactive lid metadata must still contain valid numbers",()=>{
  const raw=JSON.stringify({format:C.schema,project:patch({lid:false,drop:null})});
  assert.throws(()=>C.parse(raw),err=>err.field==="drop");
});

test("failed edits are atomic and do not consume undo or redo",()=>{
  const h=C.history();
  h.commit(patch({theme:"tides"}));
  h.undo();
  assert.throws(()=>h.commit(patch({width:0})));
  assert.equal(h.canRedo,true);
  assert.equal(h.canUndo,false);
  assert.equal(h.redo().theme,"tides");
});

test("imports form one immutable undo step and redo reproduces the exact SVG",()=>{
  const h=C.history();
  const p=C.parse(C.serialize(patch({title:"Case",width:182,paper:"Letter",theme:"citrus"})));
  const svg=D.vector(h.commit(p));
  p.title="Do not mutate";
  assert.equal(h.current.title,"Case");
  assert.throws(()=>{h.current.width=20;},TypeError);
  assert.deepEqual(h.undo(),C.defaults);
  assert.equal(h.canUndo,false);
  assert.equal(D.vector(h.redo()),svg);
});

test("a no-op preserves future edits; a real branch discards them",()=>{
  const h=C.history();
  h.commit(patch({height:29}));
  h.undo();
  h.commit({...C.defaults});
  assert.equal(h.canRedo,true);
  h.commit(patch({width:125}));
  assert.equal(h.canRedo,false);
  assert.equal(h.redo().width,125);
});

test("history keeps only the configured number of past projects",()=>{
  const h=C.history(C.defaults,2);
  [120,125,126].forEach(width=>h.commit(patch({width})));
  h.undo();h.undo();
  assert.equal(h.current.width,120);
  assert.equal(h.canUndo,false);
  h.redo();h.redo();
  assert.equal(h.current.width,126);
});

test("all example projects use the public format and have working paper plans",()=>{
  const files=fs.readdirSync(path.join(root,"examples")).filter(x=>x.endsWith(".json"));
  assert.ok(files.length>=3);
  const themes=new Set();
  for(const file of files) {
    const raw=fs.readFileSync(path.join(root,"examples",file),"utf8");
    const project=C.parse(raw);
    assert.equal(C.serialize(project),raw.replace(/\r\n/g,"\n"));
    assert.ok(C.plan(project).pages.length>0);
    themes.add(project.theme);
  }
  assert.equal(themes.size,4);
});

test("published example vectors are reproducible from the editable project",()=>{
  const example=file=>fs.readFileSync(path.join(root,"examples",file),"utf8").replace(/\r\n/g,"\n");
  const p=C.parse(example("alpine-keepsake.json"));
  assert.equal(example("alpine-keepsake.svg"),D.vector(p));
  assert.equal(example("alpine-lid-lines.svg"),D.vector(p,"lid",true));
});

test("portable build includes the full license, works outside the repo and never overwrites",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"foldcrate-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const target=path.join(dir,"包 装","box.html");
  const run=()=>spawnSync(process.execPath,[path.join(root,"tools","inline.cjs"),target],{cwd:dir,encoding:"utf8"});
  const first=run();
  assert.equal(first.status,0,first.stderr);
  const html=fs.readFileSync(target,"utf8");
  assert.ok(html.includes(fs.readFileSync(path.join(root,"LICENSE"),"utf8").trimEnd()));
  assert.doesNotMatch(html,/<(?:link|script)\b[^>]*(?:href|src)=/i);
  assert.equal((html.match(/<script>/g)||[]).length,4);
  assert.match(html,/id="artboard"/);
  fs.writeFileSync(target,"existing");
  assert.notEqual(run().status,0);
  assert.equal(fs.readFileSync(target,"utf8"),"existing");
});
