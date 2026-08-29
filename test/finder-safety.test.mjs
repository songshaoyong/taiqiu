import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const main = readFileSync(new URL("../main.js", import.meta.url), "utf8");

assert.equal(
  html.includes('src="main.js"'),
  false,
  "index.html must not statically load main.js (Finder Quick Look would start WebGL)"
);
assert.match(html, /type="importmap"/);
assert.match(html, /unpkg.com\/three@0\.185\.1/);
assert.match(main, /from "three"/);
assert.match(main, /from "three\/addons\/controls\/OrbitControls\.js"/);
assert.match(html, /isFinderPreviewShell/);
assert.match(html, /id="start-btn"/);
assert.match(main, /visibilitychange/);
assert.match(main, /webglcontextlost/);
assert.match(main, /powerPreference: "default"/);

console.log("finder-safety tests passed");
