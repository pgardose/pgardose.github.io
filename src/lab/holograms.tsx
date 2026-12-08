import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges, Line } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Stylized project symbols built from primitives. Colours go above 1.0 with
 * tone mapping off, so the bloom pass makes them glow. Each symbol fits in
 * roughly a 1.6-unit box centred on its group origin.
 */

export const CYAN = '#7fd3dc';
export const EMBER = '#e0b25c';
/** Gold above this multiplier clips toward white under bloom; keep it gold. */
export const GOLD_MAX = 1.85;

/** Brightness for the current hologram: front tier glows brighter. */
const GlowContext = createContext(1);
export function GlowProvider({ value, children }: { value: number; children: ReactNode }) {
  return <GlowContext.Provider value={value}>{children}</GlowContext.Provider>;
}

function useHoloColor(hex: string, boost = 1) {
  const glow = useContext(GlowContext);
  return useMemo(() => {
    const k = glow * boost;
    return new THREE.Color(hex).multiplyScalar(hex === EMBER ? Math.min(k, GOLD_MAX) : k);
  }, [hex, glow, boost]);
}

function HoloMaterial({ color = CYAN, boost = 1, opacity = 0.9, wireframe = false }: { color?: string; boost?: number; opacity?: number; wireframe?: boolean }) {
  const c = useHoloColor(color, boost);
  return (
    <meshBasicMaterial
      color={c}
      transparent
      opacity={opacity}
      wireframe={wireframe}
      toneMapped={false}
      depthWrite={false}
      blending={THREE.AdditiveBlending}
      side={THREE.DoubleSide}
    />
  );
}

function HoloEdges({ color = CYAN, boost = 1.6 }: { color?: string; boost?: number }) {
  const c = useHoloColor(color, boost);
  return <Edges color={c} toneMapped={false} />;
}

function HoloLine({ points, color = CYAN, boost = 1.6, width = 1.5 }: { points: [number, number, number][]; color?: string; boost?: number; width?: number }) {
  const c = useHoloColor(color, boost);
  return <Line points={points} color={c} lineWidth={width} toneMapped={false} transparent opacity={0.95} />;
}

/* ------------------------------------------------------------------ */
/* Orrery: a small spinning galaxy of file-dots, a few pulsing orange  */
/* ------------------------------------------------------------------ */
export function OrreryHolo() {
  const group = useRef<THREE.Group>(null);
  const pulses = useRef<THREE.Mesh[]>([]);
  const glow = useContext(GlowContext);

  const { positions, hot } = useMemo(() => {
    const n = 650;
    const arr = new Float32Array(n * 3);
    const rand = mulberry32(7);
    for (let i = 0; i < n; i++) {
      const arm = i % 3;
      const r = 0.12 + Math.pow(rand(), 0.8) * 0.85;
      const a = arm * ((Math.PI * 2) / 3) + r * 3.4 + (rand() - 0.5) * 0.5;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = (rand() - 0.5) * 0.09 * (1.1 - r);
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    const hotIdx = [40, 133, 260, 377, 512, 601];
    const hot = hotIdx.map((i) => new THREE.Vector3(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]));
    return { positions: arr, hot };
  }, []);

  const dotColor = useMemo(() => new THREE.Color(CYAN).multiplyScalar(1.7 * glow), [glow]);
  const ember = useHoloColor(EMBER, 3);
  const core = useHoloColor('#bff8fb', 3);

  useFrame((state, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.25;
    const t = state.clock.elapsedTime;
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const s = 1 + 0.7 * Math.max(0, Math.sin(t * 2.4 + i * 1.7));
      m.scale.setScalar(s);
    });
  });

  return (
    <group rotation={[0.42, 0, 0.12]}>
      <group ref={group}>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.035} color={dotColor} toneMapped={false} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
        {hot.map((p, i) => (
          <mesh key={i} position={p} ref={(m) => void (pulses.current[i] = m!)}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshBasicMaterial color={ember} toneMapped={false} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color={core} toneMapped={false} />
        </mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.015, 96]} />
        <HoloMaterial opacity={0.5} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* RetroBoard: floating sticky notes with tiny cursors                 */
/* ------------------------------------------------------------------ */
const NOTES: { p: [number, number, number]; ember?: boolean }[] = [
  { p: [-0.5, 0.35, 0] },
  { p: [0, 0.45, 0.05] },
  { p: [0.5, 0.3, -0.05], ember: true },
  { p: [-0.45, -0.2, 0.05] },
  { p: [0.05, -0.12, -0.05] },
  { p: [0.5, -0.3, 0.02] },
];

export function RetroBoardHolo() {
  const notes = useRef<THREE.Group[]>([]);
  const cursors = useRef<THREE.Group[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    notes.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = NOTES[i].p[1] + Math.sin(t * 1.3 + i) * 0.04;
      g.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.06;
    });
    cursors.current.forEach((g, i) => {
      if (!g) return;
      const k = t * (0.6 + i * 0.25) + i * 2;
      g.position.set(Math.sin(k) * 0.65, Math.cos(k * 1.3) * 0.45, 0.18);
    });
  });
  return (
    <group>
      {NOTES.map((n, i) => (
        <group key={i} position={n.p} ref={(g) => void (notes.current[i] = g!)}>
          <mesh>
            <planeGeometry args={[0.38, 0.38]} />
            <HoloMaterial color={n.ember ? EMBER : CYAN} opacity={0.22} />
            <HoloEdges color={n.ember ? EMBER : CYAN} />
          </mesh>
          {[0.07, 0, -0.07].map((y) => (
            <mesh key={y} position={[-0.02, y, 0.001]}>
              <planeGeometry args={[0.24, 0.018]} />
              <HoloMaterial color={n.ember ? EMBER : CYAN} opacity={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {[EMBER, CYAN].map((c, i) => (
        <group key={c} ref={(g) => void (cursors.current[i] = g!)}>
          <mesh rotation={[0, 0, Math.PI * 0.85]}>
            <coneGeometry args={[0.045, 0.13, 3]} />
            <HoloMaterial color={c} boost={2.2} opacity={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* NoteMaster AI: stacked document sheets with a quiz card popping out */
/* ------------------------------------------------------------------ */
export function NoteMasterHolo() {
  const quiz = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!quiz.current) return;
    const out = (Math.sin(t * 1.1) + 1) / 2; // 0..1
    quiz.current.position.set(0.15 + out * 0.55, 0.05 + out * 0.25, 0.12 + out * 0.15);
    quiz.current.rotation.z = -0.12 * out;
  });
  return (
    <group rotation={[0, -0.35, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[-0.25 - i * 0.06, -0.05 + i * 0.05, -i * 0.09]}>
          <mesh>
            <planeGeometry args={[0.78, 1.0]} />
            <HoloMaterial opacity={i === 0 ? 0.16 : 0.07} />
            <HoloEdges boost={i === 0 ? 1.6 : 0.8} />
          </mesh>
          {i === 0 &&
            [0.32, 0.22, 0.12, 0.02, -0.08, -0.18, -0.28].map((y, k) => (
              <mesh key={y} position={[-0.04 - (k % 3) * 0.03, y, 0.001]}>
                <planeGeometry args={[0.54 - (k % 3) * 0.06, 0.022]} />
                <HoloMaterial opacity={0.55} />
              </mesh>
            ))}
        </group>
      ))}
      <group ref={quiz}>
        <mesh>
          <planeGeometry args={[0.58, 0.48]} />
          <HoloMaterial color={EMBER} opacity={0.2} />
          <HoloEdges color={EMBER} boost={2} />
        </mesh>
        {[0.12, 0.03, -0.06, -0.15].map((y, k) => (
          <mesh key={y} position={[0, y, 0.002]}>
            <planeGeometry args={[0.44, 0.055]} />
            <HoloMaterial color={k === 2 ? EMBER : CYAN} opacity={k === 2 ? 0.9 : 0.35} boost={k === 2 ? 1.8 : 1} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* SnapNote: a phone with a page and floating LaTeX symbols            */
/* ------------------------------------------------------------------ */
type Poly = [number, number, number][];
const S = (pts: [number, number][]): Poly => pts.map(([x, y]) => [x, y, 0]);
const SYMBOLS: Poly[][] = [
  // sigma
  [S([[0.1, 0.12], [-0.1, 0.12], [0.03, 0], [-0.1, -0.12], [0.1, -0.12]])],
  // square root
  [S([[-0.14, 0], [-0.09, -0.02], [-0.03, -0.12], [0.04, 0.13], [0.16, 0.13]])],
  // pi
  [S([[-0.13, 0.08], [0.13, 0.08]]), S([[-0.06, 0.08], [-0.07, -0.12]]), S([[0.06, 0.08], [0.07, -0.08], [0.1, -0.12]])],
  // integral
  [S([[0.08, 0.13], [0.05, 0.15], [0.02, 0.12], [0, 0], [-0.02, -0.12], [-0.05, -0.15], [-0.08, -0.13]])],
];

export function SnapNoteHolo() {
  const orbit = useRef<THREE.Group>(null);
  const syms = useRef<THREE.Group[]>([]);
  useFrame((state, dt) => {
    if (orbit.current) orbit.current.rotation.y += dt * 0.5;
    const t = state.clock.elapsedTime;
    syms.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = Math.sin(t * 1.5 + i * 1.6) * 0.18 + (i % 2 ? 0.2 : -0.15);
      // keep symbols facing outward-ish while orbiting
      g.rotation.y = -(orbit.current?.rotation.y ?? 0);
    });
  });
  return (
    <group>
      <group rotation={[0, 0, -0.08]}>
        <mesh>
          <boxGeometry args={[0.62, 1.2, 0.05]} />
          <HoloMaterial opacity={0.08} />
          <HoloEdges boost={1.8} />
        </mesh>
        <mesh position={[0, 0.03, 0.03]}>
          <planeGeometry args={[0.5, 0.95]} />
          <HoloMaterial opacity={0.12} />
        </mesh>
        {[0.32, 0.22, 0.12, -0.02, -0.12, -0.22].map((y, k) => (
          <mesh key={y} position={[-0.03 + (k === 3 ? 0.05 : 0), y, 0.035]}>
            <planeGeometry args={[k === 3 ? 0.22 : 0.38, 0.02]} />
            <HoloMaterial color={k === 3 ? EMBER : CYAN} opacity={0.7} boost={k === 3 ? 1.8 : 1} />
          </mesh>
        ))}
        <mesh position={[0, -0.52, 0.03]}>
          <circleGeometry args={[0.035, 16]} />
          <HoloMaterial opacity={0.6} />
        </mesh>
      </group>
      <group ref={orbit}>
        {SYMBOLS.map((polys, i) => {
          const a = (i / SYMBOLS.length) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75]} ref={(g) => void (syms.current[i] = g!)}>
              {polys.map((p, k) => (
                <HoloLine key={k} points={p} color={i === 1 ? EMBER : CYAN} boost={2} width={2} />
              ))}
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Isla: a small low-poly island                                       */
/* ------------------------------------------------------------------ */
export function IslaHolo() {
  const spin = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.3;
    if (water.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.04;
      water.current.scale.set(s, s, 1);
    }
  });
  return (
    <group ref={spin} position={[0, -0.25, 0]}>
      <mesh>
        <cylinderGeometry args={[0.62, 0.8, 0.22, 7]} />
        <HoloMaterial opacity={0.12} />
        <HoloEdges boost={1.6} />
      </mesh>
      <mesh position={[0.15, 0.3, -0.1]}>
        <coneGeometry args={[0.38, 0.42, 6]} />
        <HoloMaterial opacity={0.1} />
        <HoloEdges boost={1.4} />
      </mesh>
      {/* palm */}
      <group position={[-0.3, 0.1, 0.25]} rotation={[0, 0, 0.18]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.02, 0.03, 0.5, 5]} />
          <HoloMaterial color={EMBER} boost={1.6} opacity={0.9} />
        </mesh>
        {[0, 1, 2, 3, 4].map((k) => (
          <mesh key={k} position={[0, 0.5, 0]} rotation={[0, (k / 5) * Math.PI * 2, 0.95]}>
            <coneGeometry args={[0.05, 0.32, 3]} />
            <HoloMaterial opacity={0.5} boost={1.4} />
          </mesh>
        ))}
      </group>
      {/* hut */}
      <mesh position={[0.35, 0.18, 0.3]}>
        <coneGeometry args={[0.1, 0.12, 4]} />
        <HoloMaterial color={EMBER} opacity={0.6} boost={1.5} />
      </mesh>
      <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <ringGeometry args={[0.92, 0.95, 48]} />
        <HoloMaterial opacity={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]}>
        <ringGeometry args={[1.08, 1.095, 48]} />
        <HoloMaterial opacity={0.3} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* EverTrace: a mini storefront with rising sales bars                  */
/* ------------------------------------------------------------------ */
const BARS = [0.25, 0.42, 0.36, 0.6, 0.85];

export function EverTraceHolo() {
  const bars = useRef<THREE.Mesh[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime % 5;
    bars.current.forEach((m, i) => {
      if (!m) return;
      const grow = THREE.MathUtils.clamp((t - i * 0.25) / 1.2, 0.02, 1);
      const eased = 1 - Math.pow(1 - grow, 3);
      m.scale.y = eased * BARS[i];
      m.position.y = -0.45 + (eased * BARS[i]) / 2;
    });
  });
  return (
    <group rotation={[0, 0.3, 0]}>
      {/* storefront frame */}
      <group position={[0, 0, -0.25]}>
        <mesh>
          <boxGeometry args={[1.3, 0.9, 0.02]} />
          <HoloMaterial opacity={0.05} />
          <HoloEdges boost={1.1} />
        </mesh>
        <HoloLine points={[[-0.7, 0.45, 0.02], [0, 0.68, 0.02], [0.7, 0.45, 0.02]]} boost={1.6} />
        {[-0.45, -0.15, 0.15, 0.45].map((x) => (
          <HoloLine key={x} points={[[x, 0.45, 0.02], [x + 0.05, 0.33, 0.1]]} color={EMBER} boost={1.6} />
        ))}
      </group>
      {BARS.map((_, i) => (
        <mesh key={i} position={[-0.44 + i * 0.22, -0.3, 0.1]} ref={(m) => void (bars.current[i] = m!)}>
          <boxGeometry args={[0.13, 1, 0.13]} />
          <HoloMaterial color={i === BARS.length - 1 ? EMBER : CYAN} opacity={0.4} boost={i === BARS.length - 1 ? 1.6 : 1} />
          <HoloEdges color={i === BARS.length - 1 ? EMBER : CYAN} boost={1.8} />
        </mesh>
      ))}
      <HoloLine points={[[-0.6, -0.45, 0.1], [0.6, -0.45, 0.1]]} boost={1.4} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Flip Tracker: a used graphics card that flips over, fans spinning,  */
/* with a gold price tag swinging beside it                            */
/* ------------------------------------------------------------------ */
const FAN_X = [-0.28, 0.28];

export function FlipTrackerHolo() {
  const card = useRef<THREE.Group>(null);
  const fans = useRef<THREE.Group[]>([]);
  const tag = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // hold, then flip half a turn: one flip every 4 seconds
    const phase = (t % 4) / 4;
    const flip = THREE.MathUtils.smoothstep(phase, 0.7, 1);
    if (card.current) card.current.rotation.y = (Math.floor(t / 4) + flip) * Math.PI;
    fans.current.forEach((f) => f && (f.rotation.z -= dt * 5));
    if (tag.current) tag.current.rotation.z = Math.sin(t * 1.6) * 0.18;
  });
  return (
    <group>
      <group ref={card} position={[-0.12, 0, 0]}>
        {/* the card's shroud */}
        <mesh>
          <boxGeometry args={[1.2, 0.46, 0.08]} />
          <HoloMaterial opacity={0.08} />
          <HoloEdges boost={1.3} />
        </mesh>
        {/* two fans, each a ring with three blades */}
        {FAN_X.map((x, i) => (
          <group key={x} position={[x, 0.02, 0.05]} ref={(g) => void (fans.current[i] = g!)}>
            <mesh>
              <ringGeometry args={[0.15, 0.17, 32]} />
              <HoloMaterial opacity={0.7} boost={1.5} />
            </mesh>
            {[0, 1, 2].map((b) => (
              <HoloLine
                key={b}
                points={[
                  [0, 0, 0],
                  [Math.cos((b * Math.PI * 2) / 3) * 0.14, Math.sin((b * Math.PI * 2) / 3) * 0.14, 0],
                ]}
                boost={1.4}
              />
            ))}
          </group>
        ))}
        {/* the gold PCIe edge */}
        <mesh position={[-0.12, -0.27, 0]}>
          <boxGeometry args={[0.6, 0.06, 0.02]} />
          <HoloMaterial color={EMBER} opacity={0.55} boost={1.5} />
        </mesh>
      </group>
      {/* price tag on a string */}
      <group ref={tag} position={[0.62, 0.42, 0.05]}>
        <HoloLine
          points={[
            [0, 0, 0],
            [0, -0.18, 0],
          ]}
          color={EMBER}
          boost={1.2}
          width={1}
        />
        <HoloLine
          points={[
            [0, -0.18, 0],
            [0.1, -0.26, 0],
            [0.1, -0.52, 0],
            [-0.1, -0.52, 0],
            [-0.1, -0.26, 0],
            [0, -0.18, 0],
          ]}
          color={EMBER}
          boost={1.7}
        />
        <mesh position={[0, -0.25, 0]}>
          <circleGeometry args={[0.022, 12]} />
          <HoloMaterial color={EMBER} opacity={0.9} boost={1.6} />
        </mesh>
      </group>
    </group>
  );
}

export const HOLOGRAMS: Record<string, () => ReactNode> = {
  orrery: OrreryHolo,
  retroboard: RetroBoardHolo,
  'notemaster-ai': NoteMasterHolo,
  snapnote: SnapNoteHolo,
  isla: IslaHolo,
  evertrace: EverTraceHolo,
  'flip-tracker': FlipTrackerHolo,
};

/** Small deterministic PRNG so the galaxy looks the same on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
