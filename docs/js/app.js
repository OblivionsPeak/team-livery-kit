/* Team Livery Kit — UI controller (browser only). Wires the DOM to the pure
 * modules in js/lib and keeps the design in localStorage. */

import { defaultDesign, serialize, deserialize, newLayer } from "./lib/design.js";
import { renderDesign } from "./lib/render.js";
import { CAR_PRESETS, presetById } from "./lib/cars.js";
import { makeZip } from "./lib/zip.js";

const STORE_KEY = "team-livery-kit/design@1";
const $ = (id) => document.getElementById(id);

let design = load();
let carId = CAR_PRESETS[0].id;

const preview = $("preview");
const pctx = preview.getContext("2d");

// ---- persistence ------------------------------------------------------------
function load() {
  try {
    const t = localStorage.getItem(STORE_KEY);
    if (t) return deserialize(t);
  } catch { /* fall through to default */ }
  return defaultDesign();
}
function save() {
  try { localStorage.setItem(STORE_KEY, serialize(design)); } catch { /* quota; ignore */ }
}

// ---- render -----------------------------------------------------------------
function render() {
  renderDesign(pctx, design, preview.width);
  const p = presetById(carId);
  $("stageNote").textContent =
    `Preview at ${preview.width}px · exports at ${p.size}x${p.size}. Flat template space — not car-UV mapped.`;
}

function paletteKeys() { return Object.keys(design.palette); }

function colorSelect(value, onChange) {
  const sel = document.createElement("select");
  for (const k of paletteKeys()) {
    const o = document.createElement("option");
    o.value = k; o.textContent = k;
    if (k === value) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener("change", () => { onChange(sel.value); save(); render(); });
  return sel;
}

function slider(label, value, min, max, step, fmt, onInput) {
  const wrap = document.createElement("div");
  wrap.className = "ctl";
  const lab = document.createElement("label");
  lab.textContent = label;
  const inp = document.createElement("input");
  inp.type = "range"; inp.min = min; inp.max = max; inp.step = step; inp.value = value;
  const val = document.createElement("span");
  val.className = "val"; val.textContent = fmt(value);
  inp.addEventListener("input", () => {
    const v = parseFloat(inp.value);
    val.textContent = fmt(v);
    onInput(v); save(); render();
  });
  wrap.append(lab, inp, val);
  return wrap;
}

// ---- palette ----------------------------------------------------------------
function buildPalette() {
  const host = $("palette");
  host.innerHTML = "";
  for (const key of paletteKeys()) {
    const sw = document.createElement("div");
    sw.className = "swatch";
    const inp = document.createElement("input");
    inp.type = "color"; inp.value = design.palette[key];
    const meta = document.createElement("div");
    meta.className = "meta";
    const b = document.createElement("b"); b.textContent = key;
    const span = document.createElement("span"); span.textContent = design.palette[key];
    meta.append(b, span);
    inp.addEventListener("input", () => {
      design.palette[key] = inp.value; span.textContent = inp.value; save(); render();
    });
    sw.append(inp, meta);
    host.appendChild(sw);
  }
}

// ---- layers -----------------------------------------------------------------
const LAYER_CTLS = {
  stripe: (l) => [
    slider("angle", l.angleDeg, 0, 180, 1, (v) => v + "°", (v) => (l.angleDeg = v)),
    slider("width", l.widthFrac, 0.01, 0.6, 0.005, (v) => v.toFixed(3), (v) => (l.widthFrac = v)),
    slider("offset", l.offsetFrac, -0.5, 0.5, 0.005, (v) => v.toFixed(3), (v) => (l.offsetFrac = v)),
  ],
  split: (l) => [
    slider("angle", l.angleDeg, 0, 180, 1, (v) => v + "°", (v) => (l.angleDeg = v)),
    slider("offset", l.offsetFrac, -0.5, 0.5, 0.005, (v) => v.toFixed(3), (v) => (l.offsetFrac = v)),
  ],
  block: (l) => [
    slider("x", l.xFrac, 0, 1, 0.005, (v) => v.toFixed(3), (v) => (l.xFrac = v)),
    slider("y", l.yFrac, 0, 1, 0.005, (v) => v.toFixed(3), (v) => (l.yFrac = v)),
    slider("width", l.wFrac, 0.02, 1, 0.005, (v) => v.toFixed(3), (v) => (l.wFrac = v)),
    slider("height", l.hFrac, 0.02, 1, 0.005, (v) => v.toFixed(3), (v) => (l.hFrac = v)),
  ],
  gradient: (l) => [
    slider("angle", l.angleDeg, 0, 360, 1, (v) => v + "°", (v) => (l.angleDeg = v)),
  ],
  base: () => [],
};

function buildLayers() {
  const host = $("layers");
  host.innerHTML = "";
  design.layers.forEach((l, i) => {
    const card = document.createElement("div");
    card.className = "layer";

    const head = document.createElement("div");
    head.className = "lhead";
    const type = document.createElement("span");
    type.className = "ltype"; type.textContent = l.type;
    const ctl = document.createElement("div");
    ctl.className = "lctl";
    ctl.append(
      iconBtn("↑", "move up", () => moveLayer(i, -1)),
      iconBtn("↓", "move down", () => moveLayer(i, 1)),
      iconBtn("✕", "delete", () => { design.layers.splice(i, 1); save(); buildLayers(); render(); }, true),
    );
    head.append(type, ctl);
    card.appendChild(head);

    card.appendChild(colorRow("color", l.color, (v) => (l.color = v)));
    if (l.type === "gradient") card.appendChild(colorRow("color 2", l.color2, (v) => (l.color2 = v)));
    for (const c of LAYER_CTLS[l.type](l)) card.appendChild(c);
    card.appendChild(slider("opacity", l.opacity ?? 1, 0, 1, 0.02, (v) => v.toFixed(2), (v) => (l.opacity = v)));

    host.appendChild(card);
  });
}

function colorRow(label, value, onChange) {
  const wrap = document.createElement("div");
  wrap.className = "ctl";
  const lab = document.createElement("label");
  lab.textContent = label;
  const sel = colorSelect(value, onChange);
  wrap.append(lab, sel);
  return wrap;
}

function iconBtn(glyph, title, onClick, danger) {
  const b = document.createElement("button");
  b.className = "icon-btn" + (danger ? " del" : "");
  b.textContent = glyph; b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

function moveLayer(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= design.layers.length) return;
  const [item] = design.layers.splice(i, 1);
  design.layers.splice(j, 0, item);
  save(); buildLayers(); render();
}

// ---- roundel ----------------------------------------------------------------
function buildRoundel() {
  const r = design.roundel || defaultRoundel();
  $("roundelOn").checked = !!(design.roundel && design.roundel.enabled);
  const host = $("roundelPanel");
  host.innerHTML = "";
  if (!design.roundel || !design.roundel.enabled) return;

  const numRow = document.createElement("div");
  numRow.className = "row";
  const numLab = document.createElement("label"); numLab.textContent = "number";
  const numIn = document.createElement("input");
  numIn.type = "text"; numIn.value = r.number; numIn.maxLength = 3; numIn.style.width = "70px";
  numIn.addEventListener("input", () => { r.number = numIn.value; save(); render(); });
  numRow.append(numLab, numIn);
  host.appendChild(numRow);

  host.appendChild(slider("size", r.sizeFrac, 0.06, 0.4, 0.005, (v) => v.toFixed(3), (v) => (r.sizeFrac = v)));
  host.appendChild(slider("pos X", r.posFrac[0], 0, 1, 0.005, (v) => v.toFixed(3), (v) => (r.posFrac[0] = v)));
  host.appendChild(slider("pos Y", r.posFrac[1], 0, 1, 0.005, (v) => v.toFixed(3), (v) => (r.posFrac[1] = v)));
  host.appendChild(colorRow("fill", r.fill, (v) => (r.fill = v)));
  host.appendChild(colorRow("text", r.textColor, (v) => (r.textColor = v)));

  const ringRow = document.createElement("div");
  ringRow.className = "row";
  const rl = document.createElement("label"); rl.className = "switch";
  const rc = document.createElement("input"); rc.type = "checkbox"; rc.checked = !!r.ring;
  rc.addEventListener("change", () => { r.ring = rc.checked; save(); buildRoundel(); render(); });
  rl.append(rc, document.createTextNode(" ring"));
  ringRow.appendChild(rl);
  host.appendChild(ringRow);
  if (r.ring) host.appendChild(colorRow("ring color", r.ringColor, (v) => (r.ringColor = v)));
}

function defaultRoundel() {
  return { enabled: true, number: "00", posFrac: [0.5, 0.42], sizeFrac: 0.2, fill: "accent", textColor: "base", ring: true, ringColor: "secondary" };
}

// ---- sponsors ---------------------------------------------------------------
function buildSponsors() {
  const host = $("sponsors");
  host.innerHTML = "";
  design.sponsors.forEach((s, i) => {
    const card = document.createElement("div");
    card.className = "sponsor";
    const t = document.createElement("input");
    t.className = "text-in"; t.type = "text"; t.value = s.text; t.placeholder = "SPONSOR TEXT";
    t.addEventListener("input", () => { s.text = t.value; save(); render(); });
    card.appendChild(t);
    card.appendChild(slider("size", s.sizeFrac, 0.015, 0.15, 0.002, (v) => v.toFixed(3), (v) => (s.sizeFrac = v)));
    card.appendChild(slider("pos X", s.posFrac[0], 0, 1, 0.005, (v) => v.toFixed(3), (v) => (s.posFrac[0] = v)));
    card.appendChild(slider("pos Y", s.posFrac[1], 0, 1, 0.005, (v) => v.toFixed(3), (v) => (s.posFrac[1] = v)));
    card.appendChild(colorRow("color", s.color, (v) => (s.color = v)));

    const del = document.createElement("button");
    del.className = "btn small ghost"; del.textContent = "Remove slot";
    del.addEventListener("click", () => { design.sponsors.splice(i, 1); save(); buildSponsors(); render(); });
    card.appendChild(del);
    host.appendChild(card);
  });
}

// ---- exports ----------------------------------------------------------------
function safeName() {
  return (design.name || "team-livery").trim().replace(/[^a-z0-9\-_]+/gi, "_").replace(/^_+|_+$/g, "") || "team-livery";
}

function renderToCanvas(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  renderDesign(c.getContext("2d"), design, size);
  return c;
}

function canvasBytes(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => blob.arrayBuffer().then((b) => resolve(new Uint8Array(b))), "image/png");
  });
}

function downloadBlob(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

async function exportPng() {
  const p = presetById(carId);
  const canvas = renderToCanvas(p.size);
  canvas.toBlob((blob) => downloadBlob(`${safeName()}_${p.id}_${p.size}.png`, blob), "image/png");
}

async function exportZip() {
  const seen = new Set();
  const files = [];
  for (const p of CAR_PRESETS) {
    const key = `${p.id}_${p.size}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const bytes = await canvasBytes(renderToCanvas(p.size));
    files.push({ name: `${safeName()}/${p.id}_${p.size}.png`, bytes });
  }
  files.push({ name: `${safeName()}/design.json`, bytes: new TextEncoder().encode(serialize(design)) });
  const zip = makeZip(files);
  downloadBlob(`${safeName()}_fleet.zip`, new Blob([zip], { type: "application/zip" }));
}

function exportJson() {
  downloadBlob(`${safeName()}.json`, new Blob([serialize(design)], { type: "application/json" }));
}

function importJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      design = deserialize(reader.result);
      $("designName").value = design.name;
      save(); buildAll(); render();
    } catch (e) {
      alert("Could not load that kit: " + e.message);
    }
  };
  reader.readAsText(file);
}

// ---- wiring -----------------------------------------------------------------
function buildCarSelect() {
  const sel = $("carSelect");
  sel.innerHTML = "";
  for (const c of CAR_PRESETS) {
    const o = document.createElement("option");
    o.value = c.id; o.textContent = c.label;
    sel.appendChild(o);
  }
  sel.value = carId;
  sel.addEventListener("change", () => { carId = sel.value; render(); });
}

function buildAll() {
  buildPalette();
  buildLayers();
  buildRoundel();
  buildSponsors();
}

function init() {
  $("designName").value = design.name;
  $("designName").addEventListener("input", (e) => { design.name = e.target.value; save(); });
  buildCarSelect();
  buildAll();
  render();

  $("btnAddLayer").addEventListener("click", () => {
    design.layers.push(newLayer($("addLayerType").value));
    save(); buildLayers(); render();
  });
  $("roundelOn").addEventListener("change", (e) => {
    if (e.target.checked) design.roundel = design.roundel ? { ...design.roundel, enabled: true } : defaultRoundel();
    else if (design.roundel) design.roundel.enabled = false;
    save(); buildRoundel(); render();
  });
  $("btnAddSponsor").addEventListener("click", () => {
    design.sponsors.push({ text: "SPONSOR", posFrac: [0.5, 0.6], sizeFrac: 0.05, color: "accent", weight: 700 });
    save(); buildSponsors(); render();
  });
  $("btnPng").addEventListener("click", exportPng);
  $("btnZip").addEventListener("click", exportZip);
  $("btnJson").addEventListener("click", exportJson);
  $("btnImport").addEventListener("click", () => $("fileImport").click());
  $("fileImport").addEventListener("change", (e) => { if (e.target.files[0]) importJson(e.target.files[0]); });
  $("btnReset").addEventListener("click", () => {
    if (!confirm("Reset to a fresh design? Your current kit will be cleared.")) return;
    design = defaultDesign();
    $("designName").value = design.name;
    save(); buildAll(); render();
  });
}

init();
