/* Optional end-to-end suite for a local Chromium + playwright-core installation.
 * STUDIO_PATH points to the source or any fresh inline build; QA_OUT is optional.
 */
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const zlib = require("node:zlib");
const {pathToFileURL} = require("node:url");
const {chromium}=require("playwright-core");
const C = require("../src/geometry.js");
const D = require("../src/draw.js");
const source = pathToFileURL(path.resolve(process.env.STUDIO_PATH || path.join(__dirname,"../index.html"))).href;
const output = process.env.QA_OUT && path.resolve(process.env.QA_OUT);
if (output) fs.mkdirSync(output,{recursive:true});
const save=(name,data)=>{if(output)fs.writeFileSync(path.join(output,name),data);};
const example=name=>path.join(__dirname,"../examples",name+".json");
const close=(x,y,tol)=>assert.ok(Math.abs(x-y)<tol,`${x} vs ${y} ± ${tol}`);

async function capture(p,name,fullPage=true) {
  if (!output) return;
  await p.mouse.move(0,0);
  await p.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
  await p.screenshot({path:path.join(output,name+".png"),fullPage,animations:"disabled"});
}

async function checkView(p,width,height) {
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const issues=await p.evaluate(()=>{
    const errors=[];
    if(document.documentElement.scrollWidth>innerWidth+1) errors.push("document overflow");
    for(const el of document.querySelectorAll("button,aside,.swatches,.fields,.canvas,.readout,#artboard,.legend,dialog[open],.project,.tools,.count")) {
      const r=el.getBoundingClientRect();
      if(!r.width || !r.height)continue;
      const name=el.id || el.className || el.tagName;
      if(r.left< -1 || r.right>innerWidth+1) errors.push("outside "+name);
      if(el.scrollWidth>el.clientWidth+3) errors.push("horizontal clip "+name);
      if(el.matches("button") && el.scrollHeight>el.clientHeight+3)errors.push("vertical clip "+name);
    }
    const board=document.getElementById("artboard").getBoundingClientRect();
    for(const el of document.querySelectorAll("#artboard text,#artboard path[id$='-cut']")) {
      const r=el.getBoundingClientRect();
      if(r.left<board.left-1 || r.top<board.top-1 || r.right>board.right+1 || r.bottom>board.bottom+1)errors.push("measurement clipped "+el.textContent);
    }
    const seen = new Set();
    for(const el of document.querySelectorAll("[id]")) {
      if(seen.has(el.id)) errors.push("duplicate id "+el.id);
      seen.add(el.id);
    }
    return errors;
  });
  assert.deepEqual(issues,[],`at ${width} × ${height}: ${issues.join(", ")}`);
}

async function download(p,id) {
  const [file]=await Promise.all([p.waitForEvent("download"),p.click("#"+id)]);
  assert.equal(await file.failure(),null);
  const data=fs.readFileSync(await file.path());
  save(file.suggestedFilename(),data);
  return data.toString("utf8");
}

async function verifyVector(p,raw,expected) {
  const result=await p.evaluate(async raw=>{
    const xml=new DOMParser().parseFromString(raw,"image/svg+xml");
    if(xml.querySelector("parsererror")) throw new Error(xml.documentElement.textContent);
    const root=xml.documentElement;
    const image=new Image();
    const url=URL.createObjectURL(new Blob([raw],{type:"image/svg+xml"}));
    image.src=url;
    await image.decode();
    URL.revokeObjectURL(url);
    const copy=document.importNode(root,true);
    copy.style.position="absolute"; copy.style.left="-20000px";
    document.body.appendChild(copy);
    const boxes=Array.from(copy.querySelectorAll('[id$="-cut"]'),el=>{
      const b=el.getBBox();
      return [b.x,b.y,b.width,b.height];
    });
    const result={
      mm:[root.getAttribute("width"),root.getAttribute("height")],
      px:[image.naturalWidth,image.naturalHeight],boxes,
      scores:root.querySelectorAll('[id$="-score"]').length,
      script:root.querySelectorAll("script,foreignObject,image").length
    };
    copy.remove();
    return result;
  },raw);
  assert.equal(result.script,0);
  assert.equal(result.boxes.length,expected.length);
  assert.equal(result.scores,expected.length);
  result.boxes.forEach(([x,y,w,h],i)=>{
    close(x,0,.001);close(y,0,.001);
    close(w,expected[i].w,.001);close(h,expected[i].h,.001);
  });
  result.mm.forEach((dim,i)=>{
    assert.match(dim,/^[0-9.]+mm$/);
    close(result.px[i],parseFloat(dim)*96/25.4,1);
  });
}

// A focused check of Chromium's own generated PDF: page boxes, count, and
// the active scale matrices preceding the two 50 mm calibration paths.
// This is not a general PDF parser. No user-supplied PDFs are processed.
function verifyPDF(data,layout) {
  const raw=data.toString("latin1");
  assert.ok(raw.startsWith("%PDF-"));
  const boxes=[...raw.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)];
  assert.equal(boxes.length,layout.pages.length);
  for(const [,w,h] of boxes) {
    close(+w*25.4/72,layout.paper.width,.45);
    close(+h*25.4/72,layout.paper.height,.45);
  }
  const spans=[];
  for(const block of raw.matchAll(/\bstream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let body;
    try {body=zlib.inflateSync(Buffer.from(block[1],"latin1")).toString("latin1");}
    catch {continue;}
    const rulers=[...body.matchAll(/0 0 m\n50 0 l\n0 0 m/g)];
    if (!rulers.length) continue;
    assert.equal(rulers.length,2,"expected two calibration paths per page");
    const lengths=rulers.map(({index},axis)=>{
      const matrices=[...body.slice(0,index).matchAll(/^([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+) [-\d.]+ [-\d.]+ cm$/gm)];
      assert.ok(matrices.length>=2,"missing PDF scale matrices");
      const first=matrices[0],last=matrices.at(-1);
      const dx=+first[1]*+last[1];
      const dy=+first[4]*+last[2];
      close(axis ? dx : dy,0,.001);
      const length=Math.hypot(dx,dy)*50*25.4/72;
      close(length,50,.035);
      return length.toFixed(4);
    });
    spans.push(lengths.join(" × "));
  }
  assert.equal(spans.length,layout.pages.length,"expected calibration bars on every page");
  console.log(`PDF ${layout.paper.width} × ${layout.paper.height} mm, ${spans.length} page(s), ruler ${spans.join(", ")} mm`);
}

async function pdf(p,name,project) {
  const data=await p.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
  save(name+".pdf",data);
  verifyPDF(data,C.plan(project));
}

async function suite() {
  const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE || undefined,
    headless:true,args:["--disable-background-networking","--no-first-run"]});
  try {
    const context=await browser.newContext({locale:"en-US",offline:true,serviceWorkers:"block",
      acceptDownloads:true,viewport:{width:1440,height:900},reducedMotion:"reduce"});
    const bad=[];
    context.on("request",request=>{if(/^https?:/.test(request.url()))bad.push(request.url());});
    await context.addInitScript(()=>{
      for(const key of ["localStorage","sessionStorage","indexedDB"]) {
        Object.defineProperty(window,key,{get(){throw new Error("Storage disabled: "+key);}});
      }
    });
    const p=await context.newPage();
    p.setDefaultTimeout(7000);
    p.on("console",m=>{if(m.type()==="error")bad.push(m.text());});
    p.on("pageerror",err=>bad.push(err.message));
    const click=id=>p.click("#"+id);
    const value=id=>p.inputValue("#"+id);
    const txt=id=>p.textContent("#"+id);
    const isOn=async id=>(await p.getAttribute("#"+id,"aria-pressed"))==="true";
    const edit=async(id,n)=>{await p.fill("#"+id,String(n));await p.press("#"+id,"Tab");};
    await p.goto(source);
    await p.waitForSelector("#artboard svg");
    assert.equal(await value("width"),"96");
    assert.match(await txt("blank"),/153\.6 × 116\.8/);
    assert.match(await txt("sheetCount"),/1 sheet/);
    for(const [w,h] of [[320,640],[360,740],[390,844],[414,896],[600,800],[768,1024],
      [900,780],[901,700],[1024,768],[1280,720],[1366,768],[1440,900]]) {
      await checkView(p,w,h);
    }
    await capture(p,"desktop-en");
    await pdf(p,"alpine-a4",C.defaults);
    await click("print");
    await checkView(p,1440,900);
    await capture(p,"print-en");
    assert.match(await txt("summary"),/1 sheet/);
    assert.equal(await p.locator("#proof [id$='-cut']").count(),2);
    await click("scope-lid");
    assert.equal(await p.locator("#proof [id$='-cut']").count(),1);
    // Exercise selection and the Print button separately from real page.pdf().
    await p.evaluate(()=>{
      window.print=()=>{
        window.dispatchEvent(new Event("beforeprint"));
        window.testPrint=[...document.querySelectorAll("#pages [id$='-cut']")].map(el=>el.id);
        window.dispatchEvent(new Event("afterprint"));
      };
    });
    await click("goPrint");
    assert.deepEqual(await p.evaluate(()=>window.testPrint),["print-0-lid-cut"]);

    const saved=await download(p,"save");
    assert.deepEqual(C.parse(saved),C.defaults);
    await click("svg");
    const full=await download(p,"getSvg");
    assert.equal(full,D.vector(C.defaults));
    await verifyVector(p,full,C.parts(C.defaults));
    await click("svg");await click("mode-clean");await click("scope-lid");
    const lines=await download(p,"getSvg");
    assert.equal(lines,D.vector(C.defaults,"lid",true));
    await verifyVector(p,lines,[C.net(C.defaults,"lid")]);
    await click("measure");
    assert.equal(await p.locator("#artboard text").count(),0);
    await click("more");
    assert.equal(await txt("fit"),"125%");
    await click("fit");await click("measure");
    await click("guide");
    assert.equal(await p.locator("#guideSteps li").count(),5);
    await p.keyboard.press("Escape");
    await click("lift");assert.equal(await isOn("lift"),false);
    await click("expand");await click("switchLift");await click("close");
    assert.equal(await isOn("lift"),true);

    await edit("width","114.3");
    assert.match(await txt("spacing"),/115\.5/);
    await p.keyboard.press("Control+z");
    assert.equal(await value("width"),"96");
    await p.keyboard.press("Control+Shift+z");
    assert.equal(await value("width"),"114.3");
    await click("undo");
    await edit("tab",24);
    assert.ok(await p.isVisible("#problem"));
    assert.ok(await p.isDisabled("#svg"));
    assert.ok(await p.isDisabled("#print"));
    await click("undo");assert.equal(await value("tab"),"12");
    await edit("notch",60);
    assert.match(await txt("problem"),/28 mm/);
    await edit("notch",0);
    await click("lidView");
    assert.doesNotMatch(await p.getAttribute("#preview-lid-cut","d"),/A/);
    await p.fill("#drop","");
    await click("lid");
    assert.ok(await p.isDisabled("#lidView"));
    assert.ok(await p.isEnabled("#svg"));
    await click("reset");

    await p.setInputFiles("#upload",example("beacon-cards"));
    await p.waitForFunction(()=>document.getElementById("width").value==="92");
    assert.ok(await isOn("Letter"));
    await checkView(p,901,700);
    await checkView(p,1440,900);
    const before=await value("title");
    await p.setInputFiles("#upload",{name:"invalid.json",mimeType:"application/json",buffer:Buffer.from('{"format":"invalid"}')});
    await p.waitForFunction(()=>document.getElementById("notice").textContent.includes("Import failed"));
    assert.equal(await value("title"),before);
    await click("undo");assert.equal(await value("width"),"96");
    await click("redo");assert.equal(await value("width"),"92");
    await p.setInputFiles("#upload",{name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.from(saved)});
    await p.waitForFunction(()=>document.getElementById("width").value==="96");
    await click("lang");
    await click("tides");
    await click("lidView");
    await edit("title","沿海手信");
    await click("expand");await click("close");
    await checkView(p,1440,900);
    await capture(p,"desktop-zh");
    await checkView(p,390,844);
    await click("artTab");await checkView(p,390,844);
    await capture(p,"mobile-zh");
    await click("svg");
    await click("scope-lid");
    const themed=await download(p,"getSvg");
    const coastal={...C.defaults,theme:"tides",title:"沿海手信"};
    assert.equal(themed,D.vector(coastal,"lid"));
    await verifyVector(p,themed,[C.net(coastal,"lid")]);
    await click("citrus");assert.ok(await isOn("citrus"));
    await click("sheets");await checkView(p,320,640);await click("close");
    await click("sizeTab");await click("reset");
    await edit("width",20);await edit("depth",320);await edit("height",120);
    await checkView(p,320,640);
    await click("lang");
    await p.selectOption("#preset","stationery");
    await checkView(p,1280,768);
    await click("sheets");await click("format-Letter");
    const tiled={...C.presets.stationery,paper:"Letter"};
    const count=C.plan(tiled).pages.length;
    await checkView(p,1280,768);
    await capture(p,"tile-proof");
    assert.match(await txt("summary"),new RegExp(`${count} sheets`));
    assert.match(await txt("join"),/10 mm/);
    for(let i=1;i<count;i++) await click("next");
    assert.ok(await p.isDisabled("#next"));
    await click("prev");await click("close");
    await pdf(p,"stationery-letter",tiled);

    await p.setInputFiles("#upload",example("citrus-tray"));
    await p.waitForFunction(()=>!document.getElementById("lid").checked);
    await click("svg");
    const tray=await download(p,"getSvg");
    const tr=C.parse(fs.readFileSync(example("citrus-tray"),"utf8"));
    assert.equal(tray,D.vector(tr));
    await verifyVector(p,tray,C.parts(tr));
    assert.deepEqual(bad,[]);
    console.log(`PASS ${source} — 12 widths, EN/中文, local edits, history, imports, SVG, print and offline operation`);
    await context.close();
  } finally {
    await browser.close();
  }
}
suite().catch(error=>{console.error(error);process.exitCode=1;});
