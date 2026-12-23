/* FoldCrate desktop and touch controller. No storage, server, or fetches. */
(function (C, Art, Draw) {
  "use strict";

  const $ = id => document.getElementById(id);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const on = (id, handler) => $(id).addEventListener("click", handler);
  const pressed = (id, state) => $(id).setAttribute("aria-pressed", String(state));
  const set = (id, text) => { $(id).textContent = text; };
  const paths = {
    edit:"M4 16L16 4Q18 2 20 4T20 8L8 20L3 21ZM14 6L18 10",
    undo:"M9 5L4 10L9 15M5 10H14A6 6 0 0 1 20 16V19",
    redo:"M15 5L20 10L15 15M19 10H10A6 6 0 0 0 4 16V19",
    open:"M3 18V6Q3 4 5 4H10L12 7H18Q20 7 20 9M3 18L6 11H22L19 20H5Q3 20 3 18Z",
    save:"M4 5Q4 3 6 3H16L21 8V19Q21 21 19 21H6Q4 21 4 19ZM8 21V14H17V21M8 3V8H15V3",
    language:"M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2ZM2 12H22M12 2C6 8 6 16 12 22C18 16 18 8 12 2Z",
    download:"M12 3V15M7 10L12 15L17 10M4 14V19Q4 21 6 21H18Q20 21 20 19V14",
    printer:"M6 8V3H18V8M6 17H3V10Q3 8 5 8H19Q21 8 21 10V17H18M6 14H18V21H6ZM17 11H18",
    sliders:"M3 7H10M14 7H21M3 17H6M10 17H21M14 7A2 2 0 1 1 10 7A2 2 0 1 1 14 7ZM10 17A2 2 0 1 1 6 17A2 2 0 1 1 10 17Z",
    box:"M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 5L17 10",
    boxes:"M2 10L12 5L22 10L12 15ZM2 10V17L12 22L22 17V10M12 15V22M2 5L12 0L22 5",
    down:"M6 9L12 15L18 9",
    right:"M9 6L15 12L9 18",
    left:"M15 6L9 12L15 18",
    reset:"M4 4V10H10M4 10A8 8 0 1 1 5 17",
    info:"M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2ZM12 11V17M12 7V7.5",
    book:"M2 4Q7 2 12 5Q17 2 22 4V20Q17 18 12 21Q7 18 2 20ZM12 5V21",
    ruler:"M2 16L16 2L22 8L8 22ZM6 12L9 15M9 9L11 11M12 6L15 9M15 3L17 5",
    minus:"M5 12H19", plus:"M5 12H19M12 5V19",
    expand:"M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
    lift:"M3 9L12 4L21 9L12 14ZM3 14L12 19L21 14",
    files:"M7 3H16L21 8V21H7ZM16 3V8H21M3 6V18M11 12H17M11 16H15",
    close:"M6 6L18 18M18 6L6 18",
    check:"M5 12L10 17L19 7"
  };
  const icon = i => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`;

  const linkedLocale = new URLSearchParams(location.search).get("lang")?.toLowerCase();
  const linkedLanguage = ["zh", "zh-cn", "zh-hans"].includes(linkedLocale) ? "zh"
    : linkedLocale === "en" ? "en" : null;
  let zh = linkedLanguage ? linkedLanguage === "zh" : navigator.language.toLowerCase().startsWith("zh");
  const t = (en, cn) => zh ? cn : en;
  const fields = Object.keys(C.ranges);
  const presetTitle = key => {
    const option = $("preset").querySelector(`option[value="${key}"]`);
    return t(option.dataset.en || option.textContent,option.dataset.z).split(" · ")[0];
  };
  const original = () => ({...C.defaults, title:presetTitle("keepsake")});
  const edits = C.history(original());
  let p = edits.current, invalid = false, part = "tray";
  let dimensions = true, lifted = true, zoom = 1, paperScope = "all";
  let timer;
  const mobile = matchMedia("(max-width:900px)");
  const themeName = key => ({
    summit:t("Alpine","山谷"), tides:t("Beacon","灯塔"),
    citrus:t("Citrus","香橙"), plain:t("Plain","素纸")
  })[key];
  const partLabel = key => key === "tray" ? t("Tray","托盘") : t("Lid","套盖");
  const pagesLabel = count => t(`${count} sheet${count===1?"":"s"}`,`${count} 张纸`);
  const gapTip = () => p.lid && p.gap < 0.2 ?
    t("Very tight fit. Glue or a small scoring error may prevent closure. Test a scrap first.",
      "余量很小，胶层或压痕误差都可能导致无法合盖。请先试装。") :
    t("Thickness is approximate. Test with the same stock before fine-tuning the gap.",
      "纸厚补偿为估值。请先用同种纸试装，再微调套盖余量。");

  function notify(message) {
    clearTimeout(timer);
    set("notice",message);
    $("notice").hidden = false;
    timer = setTimeout(() => { $("notice").hidden = true; }, 3700);
  }

  function language() {
    document.documentElement.lang = t("en","zh-CN");
    document.title = `FoldCrate — ${t("Paper box studio","纸盒工坊")}`;
    all("[data-z]").forEach(el => {
      el.dataset.en ??= el.textContent;
      el.textContent = t(el.dataset.en,el.dataset.z);
    });
    all("[data-tip]").forEach(el=>{
      const label = t(...el.dataset.tip.split("|"));
      el.title = label;
      (el.matches("label") ? el.querySelector("input") : el).setAttribute("aria-label",label);
    });
    $("lang").querySelector("span").textContent = t("中文","EN");
    $("swatches").innerHTML = C.themes.map(k=>
      `<button id="${k}" title="${themeName(k)}" aria-label="${themeName(k)}">${k==="plain" ? `<span>${themeName(k)}</span>` : Art.face(k,320,200)}<i>${icon("check")}</i></button>`
    ).join("");
    C.themes.forEach(k => on(k,()=>commit({...p,theme:k})));
    for (const k of fields) {
      const [min,max,step] = C.ranges[k];
      $(k).title = `${min} – ${max} mm · ${t("step","步长")} ${step}`;
    }
    document.querySelector(".canvas").setAttribute("aria-label",t("Dieline","展开图"));
  }

  function errorText(err) {
    const {code,field,limit} = err;
    if (code === "name") return t("Give the project a name (1–54 characters).","请填写方案名称（1 至 54 个字符）。");
    if (code === "range") {
      const [lo,hi,step] = C.ranges[field];
      const title = $(field).parentElement.querySelector("[data-z]").textContent;
      return t(`${title}: ${lo}–${hi} mm, in steps of ${step}.`,`${title}：${lo} 至 ${hi} mm，步长 ${step}。`);
    }
    if (code === "deep") return t(`Lid depth must not exceed the tray height (${limit} mm).`,`盖沿高度不可超过托盘高度（${limit} mm）。`);
    if (code === "tabs") return t(`Reduce the tab to ${limit} mm or less to avoid overlapping walls.`,`请将粘舌缩短至 ${limit} mm 以内，以免与侧壁重叠。`);
    if (code === "bite") return t(`Notch diameter: at most ${limit} mm. Leave 4 mm on each edge.`,`指槽直径最多为 ${limit} mm。边沿需保留至少 4 mm。`);
    return t("Use an unmodified FoldCrate v1 JSON file, up to 16 KiB.","请使用未损坏的 FoldCrate v1 JSON 文件，大小不超过 16 KiB。");
  }

  function sync() {
    for (const k of [...fields,"title"]) $(k).value = p[k];
    $("lid").checked = p.lid;
    $("lidFields").disabled = !p.lid;
  }

  function controls(error = null) {
    if (invalid && !error) $("notice").hidden = true;
    invalid = !!error;
    $("problem").hidden = !invalid;
    const warning = error ? errorText(error) : "";
    set("problem",warning);
    for (const el of all("[aria-invalid]")) el.removeAttribute("aria-invalid");
    if (error?.field) $(error.field).setAttribute("aria-invalid","true");
    const dirty = p !== edits.current;
    $("undo").disabled = !invalid && !dirty && !edits.canUndo;
    $("redo").disabled = invalid || dirty || !edits.canRedo;
    for (const id of ["save","print","svg","sheets","guide","A4","Letter",...C.themes]) $(id).disabled = invalid;
    $("lidFields").disabled = !$("lid").checked;
  }

  function commit(next) {
    p = edits.commit(next);
    sync();
    render();
  }

  function read(save) {
    const next = {...p, title:$("title").value, lid:$("lid").checked};
    for (const k of fields) {
      if (!next.lid && ["drop","gap","notch"].includes(k)) {
        $(k).value = p[k];
      } else {
        next[k] = $(k).valueAsNumber;
      }
    }
    try { C.validate(next); }
    catch (err) {
      controls(err);
      if (save) notify(errorText(err));
      return false;
    }
    if (save) p = edits.commit(next);
    else p = next;
    render();
    return true;
  }

  function restore(forward) {
    if (invalid || p !== edits.current) p = edits.current;
    else p = forward ? edits.redo() : edits.undo();
    sync();
    render();
  }

  function layoutArt(center) {
    const target = $("artboard"), viewport = $("workspace");
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / (target.clientWidth || 1);
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / (target.clientHeight || 1);
    target.style.width = target.style.height = zoom*100 + "%";
    viewport.classList.toggle("zoomed",zoom>1);
    viewport.scrollLeft = (center ? .5 : x)*target.clientWidth - viewport.clientWidth/2;
    viewport.scrollTop = (center ? .5 : y)*target.clientHeight - viewport.clientHeight/2;
    $("less").disabled = zoom<=1;
    $("more").disabled = zoom>=3;
    set("fit",zoom===1 ? t("Fit","适应") : `${zoom*100}%`);
  }

  function renderArt() {
    if (!p.lid) part = "tray";
    const n = C.net(p,part);
    const label = `${t("Blank","纸坯")} ${n.w} × ${n.h} mm`;
    const pitch = `${t("Score span","折线间距")} ${n.x} × ${n.y} mm`;
    $("artboard").innerHTML = Draw.preview(n,p.theme,dimensions, mobile.matches);
    $("artboard").setAttribute("aria-label",`${partLabel(part)} · ${label} · ${pitch}`);
    pressed("trayView",part==="tray");
    pressed("lidView",part==="lid");
    $("lidView").disabled = !p.lid;
    pressed("measure",dimensions);
    set("blank",label);
    set("spacing",pitch);
    layoutArt(false);
  }

  function model(id = "model") {
    return Art.folded(C.net(p),p.lid && C.net(p,"lid"),p.theme,lifted,id);
  }

  function renderModel() {
    $("model").innerHTML = model();
    $("model").setAttribute("aria-label",p.lid ?
      t("Folded tray and lid, approximate view","托盘和套盖示意图") : t("Open tray","开口托盘"));
    $("lift").hidden = !p.lid;
    pressed("lift",lifted);
    $("lift").querySelector("span").textContent = lifted ? t("Close lid","合上套盖") : t("Lift lid","提起套盖");
  }

  function render() {
    controls();
    const key = Object.keys(C.presets).find(key => [...fields,"lid"].every(k => p[k]===C.presets[key][k]));
    $("preset").value = key || "custom";
    set("tip",gapTip());
    renderArt();
    renderModel();
    set("artName",themeName(p.theme));
    C.themes.forEach(k => pressed(k,p.theme===k));
    Object.keys(C.papers).forEach(k => pressed(k,p.paper===k));
    const {paper,pages} = C.plan(p);
    $("pageSize").textContent = `@page {size:${paper.width}mm ${paper.height}mm;margin:0}`;
    set("paperSize",`${paper.width} × ${paper.height} mm`);
    const label = p.lid ? t("2 pieces","2 个部件") : t("1 piece","1 个部件");
    const tiled = pages.some(page=>page.rows*page.cols>1);
    $("sheetCount").innerHTML = `${label} · <strong>${pagesLabel(pages.length)}</strong> · ${tiled?t("Tiled","拼接"):t("Actual size","原始尺寸")}`;
  }

  function save(data, suffix, mime) {
    const a = document.createElement("a");
    const stem = p.title.trim().replace(/[\\/:*?"<>|]/g,"_").replace(/[. ]+$/g,"");
    a.download = `FoldCrate-${stem||"box"}${suffix}`;
    a.href = URL.createObjectURL(new Blob([data], {type:mime}));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }

  function saveProject() {
    if (read(true)) save(C.serialize(p),".json","application/json;charset=utf-8");
  }

  async function openProject() {
    const [file] = $("upload").files;
    if (!file) return;
    try {
      if (file.size>16384) throw new C.ProjectError("shape");
      const next = C.parse(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()));
      commit(next);
      notify(t("Project opened. Undo to go back.","方案已载入，可撤销。"));
    } catch (err) {
      notify(t("Import failed: ","载入失败：") + errorText(err));
    } finally {
      $("upload").value = "";
    }
  }

  function modal(title, content, print = false) {
    $("modal").classList.toggle("printing",print);
    set("dialogTitle",title);
    $("body").innerHTML = content;
    $("notice").hidden = true;
    $("modal").showModal();
    $("modal").scrollTop = 0;
  }

  function choices(id, list, selected, action) {
    const group = $(id);
    group.innerHTML = list.map(([key,label]) => `<button id="${id}-${key}" aria-pressed="${key===selected}">${label}</button>`).join("");
    list.forEach(([key])=>on(`${id}-${key}`,()=>{
      list.forEach(([k])=>pressed(`${id}-${k}`,key===k));
      action(key);
    }));
  }

  function scopeChooser(action) {
    $("scope").hidden = !p.lid;
    if (p.lid) choices("scope",[["all",t("Both","全部")],["tray",partLabel("tray")],["lid",partLabel("lid")]],"all",action);
  }

  function spec(nets, inside = false) {
    return `<div class="spec">${nets.map(n=>`<div><b>${partLabel(n.part)}</b><span>${inside ?
      `${n.inside.width} × ${n.inside.depth} × ${n.inside.height}` : `${n.w} × ${n.h}`} mm</span></div>`).join("")}</div>`;
  }

  function exportSVG() {
    let scope = "all", clean = false;
    modal(t("Export SVG","导出 SVG"),`
      <div id="scope" class="segmented"></div><div id="mode" class="segmented"></div>
      <h3>${t("Flat blanks · actual size","纸坯 · 原始尺寸")}</h3><div id="svgDims"></div>
      <p>${t("One SVG with 2 mm outer margins. Both pieces stack vertically, 8 mm apart. Keep the original dimensions in your editor.",
        "文件四周留白 2 mm。若导出两个部件，将上下排列并间隔 8 mm。请在编辑器中保持原始尺寸。")}</p>
      <p id="modeTip"></p>
      <button id="getSvg" class="primary">${icon("download")}${t("Download SVG","下载 SVG")}</button>`);
    function update() {
      $("svgDims").innerHTML = spec(C.parts(p,scope));
      set("modeTip",clean ? t("Cut and dashed score paths only. Assign operations before using a cutter; never cut the score paths.",
        "仅保留裁切与虚线压痕路径。使用切割机前请分配操作，不要切穿压痕。") :
        t("Includes the chosen artwork, score lines and hatched tabs. Screen measurements are not exported.",
        "包含所选图案、压痕和带斜线的粘舌，不包含屏幕标注。"));
    }
    scopeChooser(k=>{scope=k;update();});
    choices("mode",[["art",t("With artwork","含图案")],["clean",t("Lines only","仅线条")]],"art",k=>{clean=k==="clean";update();});
    on("getSvg",()=>{
      save(Draw.vector(p,scope,clean),`-${scope}${clean?"-lines":""}.svg`,"image/svg+xml;charset=utf-8");
      $("modal").close();
    });
    update();
  }

  function buildPages() {
    if (invalid) {
      $("pages").textContent = t("Invalid dimensions. Return to FoldCrate and correct the highlighted value.","尺寸无效。请返回 FoldCrate 修正标出的数值。");
      return;
    }
    const layout = C.plan(p,paperScope);
    $("pages").innerHTML = layout.pages.map((_,i) =>
      `<div class="sheet" style="height:${C.round(layout.paper.height-1)}mm">${Draw.plate(layout,i,p,zh)}</div>`
    ).join("");
  }

  function printView() {
    let layout, index = 0, selection = "all";
    modal(t("Print sheets","打印分页"),`
      <div class="print-grid">
        <div class="proof"><div id="proof"></div>
          <footer><button id="prev" class="icon" aria-label="${t("Previous page","上一页")}">${icon("left")}</button>
          <span id="position"></span><button id="next" class="icon" aria-label="${t("Next page","下一页")}">${icon("right")}</button></footer>
        </div>
        <div>
          <div id="scope" class="segmented"></div>
          <div id="format" class="segmented"></div>
          <h3 id="summary"></h3>
          <div id="paperDims"></div>
          <p>${t("<strong>100% / Actual size.</strong> Choose matching portrait paper, no margins, no headers or footers. Turn off Fit. Check both 50 mm rulers before cutting.",
            "<strong>100% / 原始尺寸。</strong> 选择相同规格的纵向纸张，边距设为无，关闭页眉页脚和缩放适配。裁切前请核对横竖两条 50 mm 标尺。")}</p>
          <p id="join"></p>
          <button id="goPrint" class="primary">${icon("printer")}${t("Print / Save PDF","打印 / 保存 PDF")}</button>
        </div>
      </div>`,true);
    function flip() {
      const page = layout.pages[index];
      $("proof").style.setProperty("--max-proof",58*layout.paper.width/layout.paper.height+"vh");
      $("proof").innerHTML = Draw.plate(layout,index,p,zh,"proof");
      set("position",`${Draw.plateName(page,zh)} · ${index+1} / ${layout.pages.length}`);
      $("prev").disabled = index===0;
      $("next").disabled = index===layout.pages.length-1;
    }
    function update() {
      layout = C.plan(p,selection);
      const tiled = layout.pages.some(page=>page.rows*page.cols>1);
      index = 0;
      set("summary",`${p.paper} · ${pagesLabel(layout.pages.length)} · ${t("Flat blanks","纸坯尺寸")}`);
      $("paperDims").innerHTML = spec(C.parts(p,selection));
      set("join",tiled ?
        t("Tile by R (row) and C (column). Trim the incoming sheet to its corner ticks. Overlap 10 mm, align the matching crosses against light, then tape the back before cutting.",
          "按 R（行）、C（列）拼接。沿角标修剪新页，重叠 10 mm，透光对准十字标，在背面贴牢再裁切。") :
        t("Solid: cut. Dashed: score. Hatching: glue tabs. Corner ticks are alignment aids, not part of the box.",
          "实线裁切，虚线压痕，斜线为粘舌。角标仅供定位，不属于纸盒。"));
      flip();
    }
    scopeChooser(k=>{selection=k;update();});
    choices("format",[["A4","A4"],["Letter","Letter"]],p.paper,k=>{commit({...p,paper:k});update();});
    on("prev",()=>{if(index>0){index--;flip();}});
    on("next",()=>{if(index<layout.pages.length-1){index++;flip();}});
    on("goPrint",()=>{
      $("modal").close();
      paperScope = selection;
      buildPages();
      window.print();
    });
    update();
  }

  function guide() {
    const steps = [
      t("<strong>Check scale.</strong> Print at 100%. Verify both rulers. Join any tiled sheets first: match row and column marks with 10 mm overlap.",
        "<strong>核对比例。</strong> 原始尺寸打印，检查横竖标尺。如有分页，先按行列标记重叠 10 mm 拼接。"),
      t("<strong>Score, then cut.</strong> Use a blunt tool and straightedge on all eight dashed lines per piece. Cut only the solid outer outline, including any notches.",
        "<strong>先压痕，再裁切。</strong> 用钝头工具和直尺沿每个部件的八条虚线压痕。仅沿实线外轮廓裁切，包括指槽。"),
      t("<strong>Fold artwork out.</strong> Turn the print face down. Raise the two walls with tabs, bend the four tabs inward, then bring up the end walls around them.",
        "<strong>图案朝外。</strong> 将印刷面朝下。竖起带粘舌的两面，把四个粘舌向内折，再将两端侧壁包在外面。"),
      t("<strong>Glue the hatched faces.</strong> Press them against the inside of the end walls. Square the corners and let dry.",
        "<strong>粘合斜线面。</strong> 在粘舌斜线面涂胶，贴紧两端侧壁的内面，校正直角并晾干。")
    ];
    if (p.lid) steps.push(t("<strong>Test the lid dry.</strong> Repeat for the lid, flip it over and try the fit before gluing. Adjust the per-side gap if needed.",
      "<strong>试装套盖。</strong> 同样折好盒盖，翻转后先试套，再粘合。必要时调整单边余量。"));
    modal(t("Assembly guide","装配指南"),`<ol id="guideSteps">${steps.map(x=>`<li>${x}</li>`).join("")}</ol>
      <h3>${t("Approximate clear size","估计净尺寸")}</h3>${spec(C.parts(p),true)}
      <p>${t("Clear width is measured at the inner tabs. Score span is the distance between opposite folds, not the inside size. Stock compensation assumes a mid-sheet fold; glue and bend radius vary.",
        "净宽按内侧粘舌处测算。折线间距不是内尺寸。纸厚补偿假设折弯发生在纸张中面，实际胶层与弯曲半径会有差异。")}</p>`);
  }

  function enlarge() {
    modal(t("Folded view","成盒预览"),`<div id="large" class="fold-preview">${model("large")}</div>
      <h3>${t("Approximate clear size","估计净尺寸")}</h3>${spec(C.parts(p),true)}
      <p>${t("Illustrative view. Seams, tab thickness and bends are simplified.","示意图简化了接缝、粘舌和折弯效果。")}</p>
      ${p.lid?'<button id="switchLift" class="primary"></button>':""}`);
    if (p.lid) {
      const name = ()=>set("switchLift",lifted?t("Close lid","合上套盖"):t("Lift lid","提起套盖"));
      on("switchLift",()=>{lifted=!lifted;renderModel();$("large").innerHTML=model("large");name();});
      name();
    }
  }

  function bindings() {
    all("[data-i]").forEach(el=>el.innerHTML=icon(el.dataset.i));
    fields.forEach(k=>{
      const [min,max,step]=C.ranges[k];
      Object.assign($(k),{min,max,step,required:true});
    });
    for (const id of ["title",...fields]) {
      $(id).addEventListener("input",()=>read(false));
      $(id).addEventListener("change",()=>read(true));
      $(id).addEventListener("keydown",event=>{
        if (event.key==="Enter") $(id).blur();
        if (event.key==="Escape") {p=edits.current;sync();render();$(id).blur();}
      });
    }
    $("lid").addEventListener("change",()=>read(true));
    $("preset").addEventListener("change",()=>{
      const key = $("preset").value;
      if (C.presets[key]) commit({...C.presets[key],paper:p.paper,title:presetTitle(key)});
    });
    on("reset",()=>{part="tray";zoom=1;lifted=dimensions=true;commit(original());});
    on("undo",()=>restore(false));
    on("redo",()=>restore(true));
    on("lang",()=>{
      zh=!zh;language();
      if (invalid) {renderArt();renderModel();read(false);}
      else render();
    });
    on("open",()=>$("upload").click());
    $("upload").addEventListener("change",openProject);
    on("save",saveProject);
    on("guide",guide);
    on("svg",exportSVG);
    on("print",printView);
    on("sheets",printView);
    on("expand",enlarge);
    on("lift",()=>{lifted=!lifted;renderModel();});
    on("close",()=>$("modal").close());
    window.addEventListener("beforeprint",buildPages);
    window.addEventListener("afterprint",()=>{paperScope="all";$("pages").replaceChildren();});
    ["A4","Letter"].forEach(k=>on(k,()=>commit({...p,paper:k})));
    ["tray","lid"].forEach(k=>on(k+"View",()=>{part=k;renderArt();}));
    on("measure",()=>{dimensions=!dimensions;renderArt();});
    for (const [key,delta] of [["less",-.25],["more",.25],["fit",0]]) {
      on(key,()=>{zoom=delta?Math.min(3,Math.max(1,zoom+delta)):1;layoutArt(!delta);});
    }
    ["size","art"].forEach(k=>on(k+"Tab",()=>{
      document.querySelector("main").classList.toggle("art-open",k==="art");
      pressed("sizeTab",k==="size");pressed("artTab",k==="art");
    }));
    const viewport = $("workspace");
    let drag = null;
    viewport.addEventListener("pointerdown",event=>{
      if (zoom===1 || event.pointerType==="touch" || event.button!==0) return;
      drag={x:event.clientX+viewport.scrollLeft, y:event.clientY+viewport.scrollTop};
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add("drag");
    });
    viewport.addEventListener("pointermove",event=>{
      if (!drag) return;
      viewport.scrollLeft=drag.x-event.clientX;
      viewport.scrollTop=drag.y-event.clientY;
    });
    viewport.addEventListener("lostpointercapture",()=>{drag=null;viewport.classList.remove("drag");});
    mobile.addEventListener("change",renderArt);
    document.addEventListener("keydown",event=>{
      if (!event.ctrlKey && !event.metaKey || event.altKey) return;
      const key=event.key.toLowerCase();
      if ($("modal").open) return;
      if (key==="s") {event.preventDefault();saveProject();}
      if (key==="p") {event.preventDefault();if(read(true))printView();}
      if (!["z","y"].includes(key)) return;
      // Preserve native input editing until the user commits the field.
      if (event.target.matches("input") && (invalid || p!==edits.current)) return;
      event.preventDefault();
      restore(key==="y" || event.shiftKey);
    });
  }

  bindings();
  language();
  sync();
  render();
})(window.Crate,window.CrateArt,window.CrateDraw);
