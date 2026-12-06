import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { CameraControls, Html, Line, Preload, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CYAN, EMBER, GOLD_MAX, GlowProvider, HOLOGRAMS } from './holograms';
import { HOLO_Y, PEDESTAL_HEIGHT, SELECTED_SCALE, TABLE_SPOT, WORKSTATION_POS, pedestalPosition } from './layout';
import { DIE_FRAG, DIE_VERT, dieGeometry, dieOutline, dieTextures } from './die';
import type { PanelProject } from './types';

const METAL = '#0e2230';

/** Render quality tier, chosen by the PerformanceMonitor in Lab. */
export type Quality = 'high' | 'medium' | 'low';

/** A pointer that moved more than a few pixels was an orbit drag, not a click. */
const isDrag = (e: ThreeEvent<MouseEvent>) => e.delta > 6;
/** Over-bright colour for bloom. Gold is capped so it glows gold instead of clipping to white. */
const glowColor = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(hex === EMBER ? Math.min(k, GOLD_MAX) : k);

type SceneProps = {
  projects: PanelProject[];
  selected: string | null;
  highlighted: string[];
  controlsRef: RefObject<CameraControls | null>;
  workstationOpen: boolean;
  onSelect: (slug: string) => void;
  onOpenWorkstation: () => void;
  onBackgroundClick: () => void;
  quality: Quality;
};

/**
 * Power-up clock shared by the holotable and the holograms: the die outline
 * traces in, the surface scans on, then the holograms rise one by one.
 */
export type PowerClock = { t0: number; skip: boolean };
const OUTLINE_S = 0.9;
const SURFACE_S = 0.7;
const RISE_AT = OUTLINE_S + 0.35;
const RISE_S = 0.6;
const RISE_STAGGER = 0.12;
const ease = (x: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp(x, 0, 1), 3);
function powerTime(clock: PowerClock, now: number) {
  if (clock.skip) return 99;
  if (clock.t0 < 0) clock.t0 = now;
  return now - clock.t0;
}

export function Scene(props: SceneProps) {
  const { projects, selected, highlighted, controlsRef, quality } = props;
  const power = useMemo<PowerClock>(() => ({ t0: -1, skip: matchMedia('(prefers-reduced-motion: reduce)').matches }), []);
  return (
    <>
      <color attach="background" args={['#050e16']} />
      <fog attach="fog" args={['#050e16', 20, 48]} />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 6, 0]} intensity={30} color={CYAN} distance={22} />
      <directionalLight position={[-6, 10, 8]} intensity={0.6} color="#a9dbe2" />

      <CameraControls
        ref={controlsRef}
        makeDefault
        minDistance={3}
        maxDistance={32}
        maxPolarAngle={Math.PI * 0.48}
        smoothTime={0.6}
      />

      <Floor onClick={props.onBackgroundClick} />
      <Holotable active={selected !== null} quality={quality} power={power} />
      <Workstation open={props.workstationOpen} onOpen={props.onOpenWorkstation} />

      {projects.map((p, i) => (
        <ProjectSlot
          key={p.slug}
          project={p}
          index={i}
          selected={selected === p.slug}
          anySelected={selected !== null || props.workstationOpen}
          dimmed={selected !== null && selected !== p.slug}
          highlighted={highlighted.includes(p.slug)}
          onSelect={props.onSelect}
          showCone={quality !== 'low'}
          power={power}
        />
      ))}

      <DieRoutes projects={projects} highlighted={highlighted} quality={quality} />

      {quality !== 'low' && (
        <Sparkles count={quality === 'high' ? 70 : 35} scale={[34, 9, 34]} position={[0, 4, 0]} size={2.2} speed={0.15} opacity={0.35} color={CYAN} />
      )}

      {/* MSAA and bloom detail are the main GPU costs; both scale down with the tier.
          The key remounts the composer so a new sample count takes effect. */}
      <EffectComposer key={quality} multisampling={quality === 'high' ? 4 : 0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1}
          luminanceSmoothing={0.3}
          intensity={0.85}
          radius={0.68}
          levels={quality === 'high' ? 8 : quality === 'medium' ? 6 : 4}
        />
      </EffectComposer>

      {/* compile every shader up front so the intro and first selection don't hitch */}
      <Preload all />
    </>
  );
}

/* ---------------- floor ---------------- */
function Floor({ onClick }: { onClick: () => void }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} onClick={(e) => (e.stopPropagation(), isDrag(e) || onClick())}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#07131d" metalness={0.5} roughness={0.75} />
      </mesh>
      <gridHelper args={[60, 60, '#1d4a55', '#0c2a33']} position={[0, 0.005, 0]} />
      {[RING_RINGS[0], RING_RINGS[1]].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[r, r + 0.03, 128]} />
          <meshBasicMaterial color={glowColor(CYAN, 0.9)} toneMapped={false} transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}
const RING_RINGS = [5.6, 8.4];

/* ---------------- central holotable: the die ---------------- */
const TABLE_TOP = 1.0;
const DIE_SIDE = 2.7;
const DIE_CUT = 0.32;
/** where tech routes leave the die: a gold pin on its front edge */
const PIN_POS = new THREE.Vector3(0, TABLE_TOP + 0.03, DIE_SIDE / 2 + 0.12);
const PROBE_R = 0.16; // in die UV units

function Holotable({ active, quality, power }: { active: boolean; quality: Quality; power: PowerClock }) {
  const rings = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const outline = useRef<any>(null);
  const pads = useRef<THREE.Group>(null);
  const probeRing = useRef<THREE.Group>(null);
  const probeTarget = useRef<THREE.Vector2 | null>(null);
  const reveal = quality !== 'low';
  const tex = useMemo(() => dieTextures(quality === 'high' ? 1024 : 512, true), [quality]);
  const geo = useMemo(() => dieGeometry(DIE_SIDE, DIE_CUT), []);
  const outlinePts = useMemo(
    () => dieOutline(DIE_SIDE + 0.06, DIE_CUT + 0.04).map(([x, y]) => [x, y, 0] as [number, number, number]),
    [],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DIE_VERT,
        fragmentShader: DIE_FRAG,
        uniforms: {
          baseMap: { value: tex.base },
          xrayMap: { value: tex.xray },
          probe: { value: new THREE.Vector2(-1, -1) },
          radius: { value: PROBE_R },
          reveal: { value: 0 },
          power: { value: 0 },
          glow: { value: 1.15 },
        },
      }),
    [tex],
  );
  useEffect(() => () => material.dispose(), [material]);

  // bond pads around the die edge, 5 a side
  const padPositions = useMemo(() => {
    const out: [number, number][] = [];
    const h = DIE_SIDE / 2 + 0.16;
    for (let i = 0; i < 5; i++) {
      const t = -0.9 + (i * 1.8) / 4;
      out.push([t, -h], [h, t], [t, h], [-h, t]);
    }
    return out.filter(([x, y]) => !(x < -0.6 && y > 0.6)); // leave the pin-1 corner clear
  }, []);

  useFrame((state, dt) => {
    const t = powerTime(power, state.clock.elapsedTime);
    const outlineP = ease(t / OUTLINE_S);
    if (outline.current) {
      const segs = outlinePts.length - 1;
      outline.current.geometry.instanceCount = Math.max(1, Math.round(segs * outlineP));
    }
    const u = material.uniforms;
    u.power.value = ease((t - OUTLINE_S * 0.6) / SURFACE_S) * 1.001;
    if (pads.current) {
      const k = ease((t - OUTLINE_S) / 0.4);
      pads.current.scale.setScalar(Math.max(k, 0.001));
    }
    if (rings.current) rings.current.rotation.z += dt * (active ? 0.6 : 0.15);
    if (beam.current) beam.current.opacity = THREE.MathUtils.damp(beam.current.opacity, active ? 0.14 : 0.0, 4, dt);
    // probe ring eases toward the pointer's hit on the die
    const target = probeTarget.current;
    const on = reveal && target !== null && !active;
    u.reveal.value = THREE.MathUtils.damp(u.reveal.value, on ? 1 : 0, 10, dt);
    if (target) u.probe.value.lerp(target, Math.min(1, dt * 14));
    if (probeRing.current) {
      probeRing.current.visible = u.reveal.value > 0.02;
      probeRing.current.position.set((u.probe.value.x - 0.5) * DIE_SIDE, (u.probe.value.y - 0.5) * DIE_SIDE, 0.012);
      probeRing.current.scale.setScalar(0.6 + 0.4 * u.reveal.value);
    }
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!reveal || e.pointerType !== 'mouse' || !e.uv) return;
    if (!probeTarget.current) {
      probeTarget.current = e.uv.clone();
      material.uniforms.probe.value.copy(e.uv);
    } else probeTarget.current.copy(e.uv);
  };
  const onOut = () => (probeTarget.current = null);

  return (
    <group>
      <mesh position={[0, TABLE_TOP / 2, 0]}>
        <cylinderGeometry args={[2.1, 2.5, TABLE_TOP, 48]} />
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
      </mesh>
      <group position={[0, TABLE_TOP + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={geo} material={material} onPointerMove={onMove} onPointerOut={onOut} />
        <Line ref={outline} points={outlinePts} color={glowColor(CYAN, 1.9)} lineWidth={1.6} toneMapped={false} position={[0, 0, 0.004]} />
        <group ref={pads} position={[0, 0, 0.006]}>
          {padPositions.map(([x, y], i) => (
            <mesh key={i} position={[x, y, 0]}>
              <planeGeometry args={[0.13, 0.13]} />
              <meshBasicMaterial color={glowColor(EMBER, 1.25)} toneMapped={false} />
            </mesh>
          ))}
        </group>
        {reveal && (
          <group ref={probeRing} visible={false}>
            <mesh>
              <ringGeometry args={[PROBE_R * DIE_SIDE, PROBE_R * DIE_SIDE + 0.018, 64]} />
              <meshBasicMaterial color={glowColor(EMBER, 1.6)} toneMapped={false} />
            </mesh>
            {Array.from({ length: 8 }, (_, i) => (
              <mesh key={i} rotation={[0, 0, (i / 8) * Math.PI * 2]} position={[0, 0, 0]}>
                <planeGeometry args={[0.012, 0.08]} />
                <meshBasicMaterial color={glowColor(EMBER, 1.6)} toneMapped={false} />
              </mesh>
            ))}
          </group>
        )}
      </group>
      {/* the selected tech's pin on the die's front edge */}
      <mesh position={PIN_POS} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.14]} />
        <meshBasicMaterial color={glowColor(EMBER, 1.5)} toneMapped={false} />
      </mesh>
      {/* a slow outer ring around the die */}
      <group ref={rings} position={[0, TABLE_TOP + 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[2.02, 2.06, 96, 1, 0, Math.PI * 1.6]} />
          <meshBasicMaterial color={glowColor(CYAN, active ? 2 : 1.2)} toneMapped={false} transparent opacity={0.9} />
        </mesh>
      </group>
      {/* projection beam, visible while a project sits on the table */}
      <mesh position={[0, TABLE_TOP + 0.9, 0]}>
        <cylinderGeometry args={[1.5, 1.9, 1.8, 48, 1, true]} />
        <meshBasicMaterial ref={beam} color={glowColor(CYAN, 1)} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------------- one project: pedestal + hologram ---------------- */
function ProjectSlot({
  project,
  index,
  selected,
  anySelected,
  dimmed,
  highlighted,
  onSelect,
  showCone,
  power,
}: {
  project: PanelProject;
  index: number;
  selected: boolean;
  anySelected: boolean;
  dimmed: boolean;
  highlighted: boolean;
  onSelect: (slug: string) => void;
  showCone: boolean;
  power: PowerClock;
}) {
  const rise = useRef<THREE.Group>(null);
  const base = useMemo(() => pedestalPosition(project.slug, index), [project.slug, index]);
  const home = useMemo(() => base.clone().setY(HOLO_Y), [base]);
  const holo = useRef<THREE.Group>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const front = project.tier === 'front';
  const glow = front ? 1.15 : 0.6;
  const Symbol = HOLOGRAMS[project.slug];

  // face the centre of the lab
  const facing = Math.atan2(base.x, base.z);

  useFrame((state, dt) => {
    // power-up: each hologram rises out of its pedestal in turn
    if (rise.current) {
      const k = ease((powerTime(power, state.clock.elapsedTime) - RISE_AT - index * RISE_STAGGER) / RISE_S);
      rise.current.position.y = (k - 1) * 1.1;
      rise.current.scale.setScalar(Math.max(k, 0.001));
    }
    const g = holo.current;
    if (!g) return;
    const target = selected ? TABLE_SPOT : home;
    g.position.x = THREE.MathUtils.damp(g.position.x, target.x, 2.2, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, target.z, 2.2, dt);
    // lift first, then settle: y overshoots while travelling
    const travel = g.position.distanceTo(target);
    const lift = Math.min(travel * 0.35, 1.4);
    const bob = Math.sin(state.clock.elapsedTime * 1.2 + index) * 0.05;
    g.position.y = THREE.MathUtils.damp(g.position.y, target.y + lift + bob, 3, dt);
    const s = selected ? SELECTED_SCALE : hovered ? 1.12 : 1;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 4, dt));
    if (ringMat.current) {
      const k = (front ? 2.2 : 1.1) * (hovered || highlighted ? 1.6 : 1) * (dimmed ? 0.6 : 1);
      ringMat.current.color.copy(highlighted ? EMBER_C : CYAN_C).multiplyScalar(highlighted ? Math.min(k, GOLD_MAX) : k);
    }
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };
  const out = () => {
    setHovered(false);
    document.body.style.cursor = '';
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDrag(e)) return;
    onSelect(project.slug);
  };

  return (
    <group>
      {/* pedestal */}
      <group position={base} rotation={[0, facing, 0]}>
        <mesh position={[0, PEDESTAL_HEIGHT / 2, 0]} onClick={click} onPointerOver={over} onPointerOut={out}>
          <cylinderGeometry args={[0.62, 0.78, PEDESTAL_HEIGHT, 6]} />
          <meshStandardMaterial color={METAL} metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[0, PEDESTAL_HEIGHT + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.58, 6]} />
          <meshBasicMaterial ref={ringMat} color={CYAN_C} toneMapped={false} />
        </mesh>
        {/* light cone from the pedestal */}
        {!selected && showCone && (
          <mesh position={[0, PEDESTAL_HEIGHT + 0.8, 0]}>
            <cylinderGeometry args={[0.85, 0.5, 1.6, 24, 1, true]} />
            <meshBasicMaterial color={glowColor(CYAN, 0.6)} transparent opacity={front ? 0.045 : 0.025} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        )}
        {/* fixed CSS size, not scaled by distance: back-tier labels stay readable */}
        <Html position={[0, PEDESTAL_HEIGHT + 0.12, 0.8]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className={`lab-tag${front ? ' lab-tag--front' : ''}${anySelected ? ' is-away' : ''}`}>{project.title}</span>
        </Html>
      </group>

      {/* hologram, which travels to the holotable when selected */}
      <group ref={holo} position={home}>
        <group ref={rise} rotation={[0, facing, 0]}>
          <GlowProvider value={glow * (dimmed ? 0.55 : 1) * (hovered ? 1.3 : 1)}>{Symbol ? <Symbol /> : null}</GlowProvider>
        </group>
        <mesh onClick={click} onPointerOver={over} onPointerOut={out}>
          <sphereGeometry args={[0.95, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
const CYAN_C = new THREE.Color(CYAN);
const EMBER_C = new THREE.Color(EMBER);

/* ---------------- tech routes: Manhattan traces from the die's pin to each project ---------------- */
const FLOOR_Y = 0.03;
function routePoints(target: THREE.Vector3, lane: number, subdivide: number): THREE.Vector3[] {
  const rimZ = 2.12;
  const baseZ = 2.75 + lane * 0.14;
  // keep clear of the table: run wide when the target is behind it
  const laneX = Math.abs(target.x) < 3.2 ? (target.x <= 0 ? -3.6 - lane * 0.14 : 3.6 + lane * 0.14) : target.x;
  const corners = [
    PIN_POS.clone(),
    new THREE.Vector3(0, TABLE_TOP + 0.03, rimZ),
    new THREE.Vector3(0, FLOOR_Y, baseZ - 0.2),
    new THREE.Vector3(0, FLOOR_Y, baseZ),
    new THREE.Vector3(laneX, FLOOR_Y, baseZ),
    new THREE.Vector3(laneX, FLOOR_Y, target.z),
    new THREE.Vector3(target.x, FLOOR_Y, target.z),
  ];
  if (subdivide <= 1) return corners;
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    for (let s = 0; s < subdivide; s++) out.push(corners[i].clone().lerp(corners[i + 1], s / subdivide));
  }
  out.push(corners[corners.length - 1]);
  return out;
}

function DieRoutes({ projects, highlighted, quality }: { projects: PanelProject[]; highlighted: string[]; quality: Quality }) {
  const targets = useMemo(
    () =>
      projects
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => highlighted.includes(p.slug))
        .map(({ p, i }) => pedestalPosition(p.slug, i)),
    [projects, highlighted],
  );
  if (targets.length === 0) return null;
  return (
    <group key={highlighted.join(',')}>
      {targets.map((t, i) => (
        <Route key={i} target={t} lane={i} quality={quality} />
      ))}
    </group>
  );
}

function Route({ target, lane, quality }: { target: THREE.Vector3; lane: number; quality: Quality }) {
  const animate = quality !== 'low' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const points = useMemo(() => routePoints(target, lane, animate ? 10 : 1), [target, lane, animate]);
  const line = useRef<any>(null);
  const start = useRef(-1);
  useFrame((state) => {
    if (!animate || !line.current) return;
    if (start.current < 0) start.current = state.clock.elapsedTime + lane * 0.09;
    const k = ease((state.clock.elapsedTime - start.current) / 0.65);
    line.current.geometry.instanceCount = Math.max(0, Math.round((points.length - 1) * k));
  });
  return <Line ref={line} points={points} color={glowColor(EMBER, 1.7)} lineWidth={quality === 'high' ? 2 : 1.4} toneMapped={false} />;
}

/* ---------------- workstation: About, résumé and contact ---------------- */
function Workstation({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const [hovered, setHovered] = useState(false);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (!screen.current) return;
    const flicker = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.04;
    screen.current.color.copy(CYAN_C).multiplyScalar((hovered || open ? 1.6 : 0.9) * flicker);
  });
  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => (e.stopPropagation(), isDrag(e) || onOpen()),
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      setHovered(false);
      document.body.style.cursor = '';
    },
  };
  const lines = [0.32, 0.2, 0.08, -0.04, -0.16, -0.28];
  return (
    <group position={WORKSTATION_POS} rotation={[0, Math.PI * 0.42, 0]}>
      {/* desk */}
      <mesh position={[0, 0.95, 0]} {...handlers}>
        <boxGeometry args={[2.6, 0.08, 1.1]} />
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.4} />
      </mesh>
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.47, 0]}>
          <boxGeometry args={[0.08, 0.94, 0.9]} />
          <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      {/* monitor with terminal glow */}
      <group position={[0, 1.75, -0.3]}>
        <mesh {...handlers}>
          <boxGeometry args={[1.7, 1.05, 0.05]} />
          <meshStandardMaterial color="#071a25" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.58, 0.93]} />
          <meshBasicMaterial ref={screen} color={CYAN_C} toneMapped={false} transparent opacity={0.16} />
        </mesh>
        {lines.map((y, i) => {
          // left-aligned terminal lines; the last one is an orange cursor block
          const w = i === 5 ? 0.1 : 0.45 + ((i * 37) % 5) * 0.16;
          const indent = i === 2 || i === 3 ? 0.12 : 0;
          return (
            <mesh key={y} position={[-0.68 + indent + w / 2, y, 0.035]}>
              <planeGeometry args={[w, 0.035]} />
              <meshBasicMaterial color={glowColor(i === 5 ? EMBER : CYAN, i === 5 ? 2.5 : 1.3)} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      {/* keyboard */}
      <mesh position={[0, 1.0, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.0, 0.3]} />
        <meshBasicMaterial color={glowColor(EMBER, hovered ? 1.4 : 0.7)} toneMapped={false} transparent opacity={0.35} />
      </mesh>
      <Html position={[0, 2.55, -0.3]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className={`lab-tag lab-tag--front${open ? ' is-away' : ''}`}>About, résumé and contact</span>
      </Html>
    </group>
  );
}
