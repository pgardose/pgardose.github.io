/**
 * Procedural chip wiring: Manhattan-routed wires on a grid with via squares at
 * both ends. Used by the flat view's background canvas and, as textures, by
 * the holotable in the 3D lab. Deterministic for a given seed, so the layout
 * doesn't jump around between loads.
 */

/** Net names drawn in the x-ray layer, from the projects and the GPU roadmap. */
export const NETS = [
  'clk',
  'rst_n',
  'alu_out',
  'warp_id',
  'gemini_req',
  'yjs_sync',
  'vram_a',
  'tree_sitter',
  'mcp_tx',
  'quiz_json',
  'sqlite_wal',
  'shader_en',
  'regfile_we',
  'latex_buf',
  'cursor_xy',
  'pc_next',
];

export type Wire = {
  pts: [number, number][];
  /** cumulative length at each point */
  cum: number[];
  total: number;
  net: string;
};

export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type WireOptions = {
  grid?: number;
  /** px² of area per wire: smaller is denser */
  areaPerWire?: number;
  seed?: number;
  maxWires?: number;
};

export function generateWires(w: number, h: number, opts: WireOptions = {}): Wire[] {
  const G = opts.grid ?? 22;
  const rand = mulberry32(opts.seed ?? 1);
  const r = (a: number, b: number) => a + rand() * (b - a);
  const n = Math.min(opts.maxWires ?? 400, Math.round((w * h) / (opts.areaPerWire ?? 9000)));
  const wires: Wire[] = [];
  for (let i = 0; i < n; i++) {
    let x = Math.round(r(0, w) / G) * G;
    let y = Math.round(r(0, h) / G) * G;
    const pts: [number, number][] = [[x, y]];
    let horiz = rand() < 0.5;
    const segs = Math.floor(r(2, 6));
    for (let s = 0; s < segs; s++) {
      const len = Math.round(r(2, 9)) * G * (rand() < 0.5 ? -1 : 1);
      if (horiz) x += len;
      else y += len;
      pts.push([x, y]);
      horiz = !horiz;
    }
    const cum = [0];
    let total = 0;
    for (let k = 1; k < pts.length; k++) {
      total += Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]);
      cum.push(total);
    }
    wires.push({ pts, cum, total, net: NETS[i % NETS.length] });
  }
  return wires;
}

/** Position along a wire, d in px from its start. */
export function pointAt(wire: Wire, d: number): [number, number] {
  const { pts, cum } = wire;
  for (let k = 1; k < pts.length; k++) {
    if (d <= cum[k]) {
      const t = (d - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
      return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t];
    }
  }
  return pts[pts.length - 1];
}

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function strokeWire(g: Ctx2D, wire: Wire) {
  g.beginPath();
  wire.pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

/** The resting wiring: dim traces and vias. Draw in CSS px (scale the context first). */
export function drawBaseLayer(g: Ctx2D, wires: Wire[], opts: { line?: string; via?: string; width?: number } = {}) {
  g.strokeStyle = opts.line ?? 'rgba(43, 96, 110, 0.55)';
  g.lineWidth = opts.width ?? 1;
  g.lineJoin = 'miter';
  g.fillStyle = opts.via ?? 'rgba(43, 96, 110, 0.8)';
  for (const w of wires) {
    strokeWire(g, w);
    const [sx, sy] = w.pts[0];
    const [ex, ey] = w.pts[w.pts.length - 1];
    g.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    g.fillRect(ex - 2.5, ey - 2.5, 5, 5);
  }
}

/** X-ray colours: the lab's holotable keeps the violet oxide; the flat view's probe is teal. */
const XRAY = {
  oxide: { fill: 'rgba(20, 24, 52, 0.92)', hatch: 'rgba(138, 124, 240, 0.14)', wire: 'rgba(160, 150, 255, 0.95)' },
  trace: { fill: 'rgba(4, 26, 34, 0.94)', hatch: 'rgba(138, 124, 240, 0.06)', wire: 'rgba(127, 211, 220, 0.95)' },
};

/**
 * The x-ray layer under the probe: hatched metal, bright wires, gold vias and
 * net names. Draw in CSS px over a w×h area.
 */
export function drawXrayLayer(
  g: Ctx2D,
  wires: Wire[],
  w: number,
  h: number,
  opts: { font?: string; labels?: boolean; width?: number; palette?: keyof typeof XRAY } = {},
) {
  const c = XRAY[opts.palette ?? 'oxide'];
  g.fillStyle = c.fill;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = c.hatch;
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x < w; x += 11) {
    g.moveTo(x + 0.5, 0);
    g.lineTo(x + 0.5, h);
  }
  g.stroke();
  g.strokeStyle = c.wire;
  g.lineWidth = opts.width ?? 1.4;
  g.lineJoin = 'miter';
  for (const wire of wires) strokeWire(g, wire);
  g.fillStyle = '#e0b25c';
  for (const wire of wires) {
    const [sx, sy] = wire.pts[0];
    const [ex, ey] = wire.pts[wire.pts.length - 1];
    g.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    g.fillRect(ex - 2.5, ey - 2.5, 5, 5);
  }
  if (opts.labels !== false) {
    g.font = opts.font ?? "500 11px 'Saira Semi Condensed', sans-serif";
    g.fillStyle = 'rgba(228, 237, 241, 0.85)';
    for (const wire of wires) g.fillText(wire.net, wire.pts[0][0] + 6, wire.pts[0][1] - 5);
  }
}
