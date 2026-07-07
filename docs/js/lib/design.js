/* The team design model + (de)serialization. One design@1 document is the
 * reusable "brand kit": palette + ordered motif layers + number + sponsors.
 * Pure — safe to import from Node tests. */

export const DESIGN_FORMAT = "team-livery-kit/design@1";

export function defaultDesign() {
  return {
    format: DESIGN_FORMAT,
    name: "New Team Design",
    palette: {
      base: "#0a1f3c",
      secondary: "#c8102e",
      accent: "#ffffff",
      metal: "#9aa3ad",
    },
    layers: [
      { type: "base", color: "base", opacity: 1 },
      { type: "stripe", color: "secondary", opacity: 1, angleDeg: 24, widthFrac: 0.16, offsetFrac: 0.02 },
      { type: "stripe", color: "accent", opacity: 1, angleDeg: 24, widthFrac: 0.03, offsetFrac: 0.11 },
    ],
    roundel: {
      enabled: true, number: "39", posFrac: [0.5, 0.42], sizeFrac: 0.2,
      fill: "accent", textColor: "base", ring: true, ringColor: "secondary",
    },
    sponsors: [
      { text: "OPERATION MOTORSPORT", posFrac: [0.5, 0.7], sizeFrac: 0.05, color: "accent", weight: 800 },
    ],
  };
}

// Resolve a color reference (palette key or literal #hex) to a hex string.
export function resolveColor(design, ref) {
  if (typeof ref === "string" && ref.startsWith("#")) return ref;
  const p = design && design.palette ? design.palette : {};
  return p[ref] || "#ff00ff";
}

const LAYER_TYPES = new Set(["base", "stripe", "split", "block", "gradient"]);

export function newLayer(type) {
  switch (type) {
    case "base": return { type, color: "base", opacity: 1 };
    case "stripe": return { type, color: "secondary", opacity: 1, angleDeg: 20, widthFrac: 0.12, offsetFrac: 0 };
    case "split": return { type, color: "secondary", opacity: 1, angleDeg: 30, offsetFrac: 0 };
    case "block": return { type, color: "secondary", opacity: 1, xFrac: 0.1, yFrac: 0.1, wFrac: 0.3, hFrac: 0.2 };
    case "gradient": return { type, color: "base", color2: "secondary", opacity: 0.85, angleDeg: 90 };
    default: throw new Error("unknown layer type: " + type);
  }
}

export function serialize(design) {
  return JSON.stringify({ ...design, format: DESIGN_FORMAT }, null, 2);
}

// Parse + validate + coerce a design document. Throws on unrecoverable input.
export function deserialize(text) {
  const raw = typeof text === "string" ? JSON.parse(text) : text;
  if (!raw || typeof raw !== "object") throw new Error("not an object");
  if (raw.format && raw.format !== DESIGN_FORMAT) {
    throw new Error("unexpected format: " + raw.format);
  }
  const base = defaultDesign();
  const d = {
    format: DESIGN_FORMAT,
    name: typeof raw.name === "string" ? raw.name : base.name,
    palette: { ...base.palette, ...(raw.palette || {}) },
    layers: Array.isArray(raw.layers) && raw.layers.length
      ? raw.layers.filter((l) => l && LAYER_TYPES.has(l.type)).map(coerceLayer)
      : base.layers,
    roundel: raw.roundel === null ? null : { ...base.roundel, ...(raw.roundel || {}) },
    sponsors: Array.isArray(raw.sponsors) ? raw.sponsors.map(coerceSponsor) : base.sponsors,
  };
  return d;
}

function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }

function coerceLayer(l) {
  const out = { type: l.type, color: l.color || "secondary", opacity: num(l.opacity, 1) };
  if (l.type === "gradient") out.color2 = l.color2 || "base";
  for (const k of ["angleDeg", "widthFrac", "offsetFrac", "xFrac", "yFrac", "wFrac", "hFrac"]) {
    if (k in l) out[k] = num(l[k], 0);
  }
  return out;
}

function coerceSponsor(s) {
  return {
    text: typeof s.text === "string" ? s.text : "",
    posFrac: Array.isArray(s.posFrac) ? [num(s.posFrac[0], 0.5), num(s.posFrac[1], 0.5)] : [0.5, 0.5],
    sizeFrac: num(s.sizeFrac, 0.05),
    color: s.color || "accent",
    weight: num(s.weight, 700),
  };
}
