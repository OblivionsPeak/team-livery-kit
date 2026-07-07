/* Draw a design onto a Canvas 2D context at a given pixel size. Depends only on
 * geometry + design, so a mock 2D context (see tests) can exercise it in Node.
 * All motif coordinates are unit-space and scaled by `size` here. */

import { stripePolygon, splitPolygon, blockPolygon, roundelCircle } from "./geometry.js";
import { resolveColor } from "./design.js";
import { readableInk } from "./color.js";

function fillPoly(ctx, poly, size, color) {
  if (!poly || poly.length < 3) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(poly[0][0] * size, poly[0][1] * size);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0] * size, poly[i][1] * size);
  ctx.closePath();
  ctx.fill();
}

export function renderDesign(ctx, design, size) {
  ctx.clearRect(0, 0, size, size);
  for (const layer of design.layers || []) {
    ctx.globalAlpha = typeof layer.opacity === "number" ? layer.opacity : 1;
    const col = resolveColor(design, layer.color);
    if (layer.type === "base") {
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, size, size);
    } else if (layer.type === "gradient") {
      const th = ((layer.angleDeg || 0) * Math.PI) / 180;
      const dx = Math.cos(th), dy = Math.sin(th);
      const g = ctx.createLinearGradient(
        (0.5 - dx * 0.5) * size, (0.5 - dy * 0.5) * size,
        (0.5 + dx * 0.5) * size, (0.5 + dy * 0.5) * size,
      );
      g.addColorStop(0, col);
      g.addColorStop(1, resolveColor(design, layer.color2 || layer.color));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else if (layer.type === "stripe") {
      fillPoly(ctx, stripePolygon(layer), size, col);
    } else if (layer.type === "split") {
      fillPoly(ctx, splitPolygon(layer), size, col);
    } else if (layer.type === "block") {
      fillPoly(ctx, blockPolygon(layer), size, col);
    }
  }
  ctx.globalAlpha = 1;

  if (design.roundel && design.roundel.enabled) drawRoundel(ctx, design, size);
  for (const s of design.sponsors || []) drawSponsor(ctx, design, s, size);
}

function drawRoundel(ctx, design, size) {
  const r = design.roundel;
  const { cx, cy, r: rad } = roundelCircle(r);
  const px = cx * size, py = cy * size, rp = rad * size;
  const fill = resolveColor(design, r.fill);
  if (r.ring) {
    ctx.fillStyle = resolveColor(design, r.ringColor || "secondary");
    ctx.beginPath();
    ctx.arc(px, py, rp * 1.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(px, py, rp, 0, Math.PI * 2);
  ctx.fill();

  const text = String(r.number == null ? "" : r.number);
  if (text) {
    ctx.fillStyle = resolveColor(design, r.textColor) || readableInk(fill);
    ctx.font = `800 ${Math.round(rp * 1.1)}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, px, py + rp * 0.04);
  }
}

function drawSponsor(ctx, design, s, size) {
  if (!s.text) return;
  ctx.fillStyle = resolveColor(design, s.color);
  ctx.font = `${s.weight || 700} ${Math.round((s.sizeFrac || 0.05) * size)}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s.text, (s.posFrac ? s.posFrac[0] : 0.5) * size, (s.posFrac ? s.posFrac[1] : 0.5) * size);
}
