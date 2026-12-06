import * as THREE from 'three';
import { drawBaseLayer, drawXrayLayer, generateWires } from '../lib/wiring';

/**
 * Textures for the die projected on the holotable: the resting wiring and the
 * x-ray layer the probe ring reveals. Same generator as the flat view's
 * background, drawn into a square canvas.
 */
export type DieTextures = { base: THREE.CanvasTexture; xray: THREE.CanvasTexture | null };

const cache = new Map<string, DieTextures>();

export function dieTextures(size: number, withXray: boolean): DieTextures {
  const key = `${size}:${withXray}`;
  const hit = cache.get(key);
  if (hit) return hit;

  // draw in a fixed 440px "css" space so wire density doesn't change with resolution
  const S = 440;
  const k = size / S;
  const wires = generateWires(S, S, { grid: 22, areaPerWire: 1500, seed: 11 });

  const make = (draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    g.scale(k, k);
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const base = make((g) => {
    g.fillStyle = '#0b1a26';
    g.fillRect(0, 0, S, S);
    // faint oxide hatching
    g.strokeStyle = 'rgba(138, 124, 240, 0.08)';
    g.beginPath();
    for (let x = 0; x < S; x += 8) {
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, S);
    }
    g.stroke();
    drawBaseLayer(g, wires, { line: 'rgba(127, 211, 220, 0.55)', via: 'rgba(127, 211, 220, 0.75)', width: 1.4 });
  });
  const xray = withXray ? make((g) => drawXrayLayer(g, wires, S, S, { labels: size >= 1024, width: 1.8 })) : null;

  const out = { base, xray };
  cache.set(key, out);
  return out;
}

/** A square die with the pin-1 corner cut, centred on the origin in the XY plane, UVs 0..1. */
export function dieGeometry(side: number, cut: number) {
  const h = side / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-h + cut, h);
  shape.lineTo(h, h);
  shape.lineTo(h, -h);
  shape.lineTo(-h, -h);
  shape.lineTo(-h, h - cut);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + h) / side, (pos.getY(i) + h) / side);
  uv.needsUpdate = true;
  return geo;
}

/** The die outline (pin-1 corner cut), subdivided so it can be traced in point by point. */
export function dieOutline(side: number, cut: number, steps = 24): [number, number][] {
  const h = side / 2;
  const corners: [number, number][] = [
    [-h + cut, h],
    [h, h],
    [h, -h],
    [-h, -h],
    [-h, h - cut],
    [-h + cut, h],
  ];
  const pts: [number, number][] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[i + 1];
    for (let s = 0; s < steps; s++) pts.push([ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps]);
  }
  pts.push(corners[corners.length - 1]);
  return pts;
}

export const DIE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const DIE_FRAG = /* glsl */ `
  uniform sampler2D baseMap;
  uniform sampler2D xrayMap;
  uniform vec2 probe;
  uniform float radius;
  uniform float reveal;
  uniform float power;
  uniform float glow;
  varying vec2 vUv;
  void main() {
    // power-up: the surface scans in from the pin-1 edge
    float scan = 1.0 - vUv.y;
    if (scan > power) discard;
    vec3 col = texture2D(baseMap, vUv).rgb * glow;
    float edge = smoothstep(power - 0.04, power, scan);
    col += vec3(0.5, 0.83, 0.86) * edge * 1.6;
    if (reveal > 0.0) {
      float d = distance(vUv, probe);
      float m = reveal * (1.0 - smoothstep(radius - 0.006, radius, d));
      col = mix(col, texture2D(xrayMap, vUv).rgb * 1.25, m);
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;
