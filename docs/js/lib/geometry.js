/* Pure 2D geometry in the unit square [0,1]x[0,1]. The renderer scales the
 * returned polygons/shapes up to pixel space, so every motif is resolution
 * independent — the same design renders identically at 1024 or 2048. */

export const UNIT_SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];

// Sutherland-Hodgman clip of a convex polygon by the half-plane nx*x+ny*y <= c.
export function clipHalfPlane(poly, nx, ny, c) {
  const out = [];
  const n = poly.length;
  const EPS = 1e-12;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = nx * a[0] + ny * a[1] - c;
    const db = nx * b[0] + ny * b[1] - c;
    const aIn = da <= EPS;
    const bIn = db <= EPS;
    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

// A stripe: the band of the square within widthFrac of a center line that runs
// at angleDeg through the middle, shifted by offsetFrac along its normal.
export function stripePolygon({ angleDeg = 0, widthFrac = 0.2, offsetFrac = 0 } = {}) {
  const th = (angleDeg * Math.PI) / 180;
  const nx = Math.cos(th + Math.PI / 2);
  const ny = Math.sin(th + Math.PI / 2);
  const cCenter = nx * 0.5 + ny * 0.5; // n . center
  const half = widthFrac / 2;
  let poly = clipHalfPlane(UNIT_SQUARE, nx, ny, cCenter + offsetFrac + half);
  poly = clipHalfPlane(poly, -nx, -ny, -(cCenter + offsetFrac - half));
  return poly;
}

// A split: one half of the square divided by a line at angleDeg through center.
export function splitPolygon({ angleDeg = 0, offsetFrac = 0 } = {}) {
  const th = (angleDeg * Math.PI) / 180;
  const nx = Math.cos(th + Math.PI / 2);
  const ny = Math.sin(th + Math.PI / 2);
  const cCenter = nx * 0.5 + ny * 0.5;
  return clipHalfPlane(UNIT_SQUARE, nx, ny, cCenter + offsetFrac);
}

// An axis-aligned rectangle block, top-left based, in fractions of the square.
export function blockPolygon({ xFrac = 0.1, yFrac = 0.1, wFrac = 0.3, hFrac = 0.3 } = {}) {
  const x0 = xFrac, y0 = yFrac, x1 = xFrac + wFrac, y1 = yFrac + hFrac;
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

// A circle (number roundel), center + radius in unit space.
export function roundelCircle({ posFrac = [0.5, 0.5], sizeFrac = 0.2 } = {}) {
  return { cx: posFrac[0], cy: posFrac[1], r: sizeFrac / 2 };
}

// --- test/inspection helpers -------------------------------------------------

export function polyBounds(poly) {
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const [x, y] of poly) {
    if (x < minx) minx = x;
    if (y < miny) miny = y;
    if (x > maxx) maxx = x;
    if (y > maxy) maxy = y;
  }
  return { minx, miny, maxx, maxy };
}

export function polyArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
}
