"use strict";
/* Join only local, known assets. The output path is always create-only. */
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const target = path.resolve(process.argv[2] || "dist/foldcrate.html");
if (!/\.html?$/i.test(target)) throw new Error("Choose a new .html or .htm output file.");
let html = read("index.html");
const license = read("LICENSE").trimEnd();
html = html.replace("<!doctype html>",()=>`<!doctype html>\n<!--\n${license}\n-->\n`);
const css = read("src/studio.css");
if (/<\/style/i.test(css)) throw new Error("Inline CSS cannot contain closing style tags.");
html = html.replace('<link rel="stylesheet" href="src/studio.css">',()=>`<style>\n${css}\n</style>`);
for (const name of ["geometry","art","draw","app"]) {
  const src = `src/${name}.js`;
  const tag = `<script src="${src}"></script>`;
  const code = read(src);
  if (!html.includes(tag) || /<\/script/i.test(code)) throw new Error(`Unexpected script: ${src}`);
  html = html.replace(tag,()=>`<script>\n${code}\n</script>`);
}
if (/<(?:link|script)\b[^>]*(?:href|src)=/i.test(html)) throw new Error("Unbundled asset.");
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,html,{flag:"wx",encoding:"utf8"});
console.log(`Created ${target} (${Buffer.byteLength(html)} bytes)`);
