/* Node test runner for the pure Team Livery Kit modules. Run: node run-tests.mjs
 * No dependencies; a tiny mock 2D context exercises the renderer. */

import { parseHex, toHex, readableInk } from "../js/lib/color.js";
import {
  stripePolygon, splitPolygon, blockPolygon, roundelCircle,
  polyBounds, polyArea, clipHalfPlane, UNIT_SQUARE,
} from "../js/lib/geometry.js";
import { defaultDesign, serialize, deserialize, resolveColor, newLayer } from "../js/lib/design.js";
import { renderDesign } from "../js/lib/render.js";
import { crc32, makeZip } from "../js/lib/zip.js";

let pass = 0, fail = 0;
const approx = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
function ok(name, cond) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name); }
}

// --- color -------------------------------------------------------------------
console.log("[1/6] color");
ok("parse #rrggbb", (() => { const c = parseHex("#0a1f3c"); return c.r === 10 && c.g === 31 && c.b === 60; })());
ok("parse shorthand #abc", (() => { const c = parseHex("#abc"); return c.r === 0xaa && c.g === 0xbb && c.b === 0xcc; })());
ok("reject bad hex", parseHex("#xyz") === null && parseHex("nope") === null);
ok("roundtrip toHex", toHex({ r: 10, g: 31, b: 60 }) === "#0a1f3c");
ok("readable ink over dark", readableInk("#0a1f3c") === "#ffffff");
ok("readable ink over light", readableInk("#ffffff") === "#0a0a0a");

// --- geometry ----------------------------------------------------------------
console.log("[2/6] geometry");
{
  const h = stripePolygon({ angleDeg: 0, widthFrac: 0.2, offsetFrac: 0 });
  const b = polyBounds(h);
  ok("horizontal stripe band y in [0.4,0.6]", approx(b.miny, 0.4) && approx(b.maxy, 0.6) && approx(b.minx, 0) && approx(b.maxx, 1));
  ok("horizontal stripe area = width", approx(polyArea(h), 0.2, 1e-9));
}
{
  const v = stripePolygon({ angleDeg: 90, widthFrac: 0.3, offsetFrac: 0 });
  const b = polyBounds(v);
  ok("vertical stripe band x in [0.35,0.65]", approx(b.minx, 0.35) && approx(b.maxx, 0.65));
}
{
  const off = stripePolygon({ angleDeg: 0, widthFrac: 0.1, offsetFrac: 0.2 });
  const b = polyBounds(off);
  ok("offset stripe shifts band", approx(b.miny, 0.65) && approx(b.maxy, 0.75));
}
{
  const s = splitPolygon({ angleDeg: 90, offsetFrac: 0 });
  ok("vertical split is half the square", approx(polyArea(s), 0.5, 1e-9));
}
{
  const blk = blockPolygon({ xFrac: 0.1, yFrac: 0.2, wFrac: 0.3, hFrac: 0.4 });
  ok("block area = w*h", approx(polyArea(blk), 0.12, 1e-12));
  const b = polyBounds(blk);
  ok("block bounds", approx(b.minx, 0.1) && approx(b.maxy, 0.6));
}
{
  const c = roundelCircle({ posFrac: [0.5, 0.4], sizeFrac: 0.2 });
  ok("roundel center+radius", c.cx === 0.5 && c.cy === 0.4 && approx(c.r, 0.1));
}
ok("clip empties when fully outside", clipHalfPlane(UNIT_SQUARE, 1, 0, -1).length === 0);

// --- design ------------------------------------------------------------------
console.log("[3/6] design");
{
  const d = defaultDesign();
  ok("default has base layer first", d.layers[0].type === "base");
  ok("resolve palette ref", resolveColor(d, "secondary") === "#c8102e");
  ok("resolve literal hex passthrough", resolveColor(d, "#123456") === "#123456");
  ok("resolve unknown -> magenta", resolveColor(d, "nope") === "#ff00ff");
  const round = deserialize(serialize(d));
  ok("serialize/deserialize roundtrip", JSON.stringify(round) === JSON.stringify(d));
  ok("newLayer stripe defaults", newLayer("stripe").type === "stripe" && "angleDeg" in newLayer("stripe"));
}
ok("deserialize rejects wrong format", (() => {
  try { deserialize(JSON.stringify({ format: "other/1" })); return false; } catch { return true; }
})());
ok("deserialize drops unknown layer types", (() => {
  const d = deserialize({ layers: [{ type: "base", color: "base" }, { type: "bogus" }] });
  return d.layers.length === 1;
})());
ok("deserialize null roundel stays null", deserialize({ roundel: null }).roundel === null);

// --- render (mock 2D context) ------------------------------------------------
console.log("[4/6] render");
function mockCtx() {
  const calls = [];
  const rec = (name) => (...a) => calls.push([name, ...a]);
  return {
    calls,
    globalAlpha: 1, fillStyle: "", font: "", textAlign: "", textBaseline: "",
    clearRect: rec("clearRect"), fillRect: rec("fillRect"),
    beginPath: rec("beginPath"), moveTo: rec("moveTo"), lineTo: rec("lineTo"),
    closePath: rec("closePath"), fill: rec("fill"), arc: rec("arc"),
    fillText: rec("fillText"),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
}
{
  const ctx = mockCtx();
  renderDesign(ctx, defaultDesign(), 2048);
  ok("render clears once", ctx.calls.filter((c) => c[0] === "clearRect").length === 1);
  ok("render base fills full square", ctx.calls.some((c) => c[0] === "fillRect" && c[3] === 2048 && c[4] === 2048));
  ok("render draws stripe polygons", ctx.calls.filter((c) => c[0] === "fill").length >= 2);
  ok("render draws roundel arc", ctx.calls.some((c) => c[0] === "arc"));
  ok("render draws number + sponsor text", ctx.calls.filter((c) => c[0] === "fillText").length >= 2);
}

// --- zip ---------------------------------------------------------------------
console.log("[5/6] zip");
ok("crc32 known vector 123456789", crc32(new TextEncoder().encode("123456789")) === 0xcbf43926);
ok("crc32 empty is 0", crc32(new Uint8Array(0)) === 0);
{
  const enc = new TextEncoder();
  const zip = makeZip([
    { name: "a.txt", bytes: enc.encode("hello") },
    { name: "b.txt", bytes: enc.encode("world!") },
  ]);
  const dv = new DataView(zip.buffer);
  ok("zip starts with local file header magic", dv.getUint32(0, true) === 0x04034b50);
  ok("zip ends with EOCD magic", dv.getUint32(zip.length - 22, true) === 0x06054b50);
  ok("zip EOCD records 2 entries", dv.getUint16(zip.length - 22 + 10, true) === 2);
  ok("zip contains both names", (() => {
    const s = new TextDecoder().decode(zip);
    return s.includes("a.txt") && s.includes("b.txt");
  })());
}

// --- integration -------------------------------------------------------------
console.log("[6/6] integration");
{
  const d = deserialize(serialize(defaultDesign()));
  const ctx = mockCtx();
  renderDesign(ctx, d, 1024);
  ok("roundtripped design still renders", ctx.calls.length > 5);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
