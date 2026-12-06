import { useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { CameraControls, Html, Line, Preload, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CYAN, EMBER, GlowProvider, HOLOGRAMS } from './holograms';
import { HOLO_Y, PEDESTAL_HEIGHT, SELECTED_SCALE, TABLE_SPOT, WORKSTATION_POS, pedestalPosition } from './layout';
import type { PanelProject } from './types';

const METAL = '#0d2534';

/** Render quality tier, chosen by the PerformanceMonitor in Lab. */
export type Quality = 'high' | 'medium' | 'low';

/** A pointer that moved more than a few pixels was an orbit drag, not a click. */
const isDrag = (e: ThreeEvent<MouseEvent>) => e.delta > 6;
const glowColor = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k);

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

export function Scene(props: SceneProps) {
  const { projects, selected, highlighted, controlsRef, quality } = props;
  return (
    <>
      <color attach="background" args={['#050e16']} />
      <fog attach="fog" args={['#050e16', 20, 48]} />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 6, 0]} intensity={30} color={CYAN} distance={22} />
      <directionalLight position={[-6, 10, 8]} intensity={0.6} color="#9fdfff" />

      <CameraControls
        ref={controlsRef}
        makeDefault
        minDistance={3}
        maxDistance={32}
        maxPolarAngle={Math.PI * 0.48}
        smoothTime={0.6}
      />

      <Floor onClick={props.onBackgroundClick} />
      <Holotable active={selected !== null} />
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
        />
      ))}

      <TechLines projects={projects} highlighted={highlighted} selected={selected} />

      {quality !== 'low' && (
        <Sparkles count={quality === 'high' ? 70 : 35} scale={[34, 9, 34]} position={[0, 4, 0]} size={2.2} speed={0.15} opacity={0.35} color={CYAN} />
      )}

      {/* MSAA and bloom detail are the main GPU costs; both scale down with the tier.
          The key remounts the composer so a new sample count takes effect. */}
      <EffectComposer key={quality} multisampling={quality === 'high' ? 4 : 0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1}
          luminanceSmoothing={0.2}
          intensity={1.15}
          radius={0.72}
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
        <meshStandardMaterial color="#061722" metalness={0.5} roughness={0.75} />
      </mesh>
      <gridHelper args={[60, 60, '#1b5560', '#0f3440']} position={[0, 0.005, 0]} />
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

/* ---------------- central holotable ---------------- */
function Holotable({ active }: { active: boolean }) {
  const rings = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    if (rings.current) rings.current.rotation.z += dt * (active ? 0.6 : 0.15);
    if (beam.current) beam.current.opacity = THREE.MathUtils.damp(beam.current.opacity, active ? 0.14 : 0.0, 4, dt);
  });
  const top = 1.0;
  return (
    <group>
      <mesh position={[0, top / 2, 0]}>
        <cylinderGeometry args={[2.1, 2.5, top, 48]} />
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, top + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.05, 64]} />
        <meshBasicMaterial color={glowColor(CYAN, 0.35)} toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <group ref={rings} position={[0, top + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {[0.6, 1.2, 1.85].map((r, i) => (
          <mesh key={r}>
            <ringGeometry args={[r, r + (i === 2 ? 0.05 : 0.02), 64, 1, 0, Math.PI * (i === 1 ? 1.4 : 2)]} />
            <meshBasicMaterial color={glowColor(i === 1 ? EMBER : CYAN, active ? 2.4 : 1.4)} toneMapped={false} transparent opacity={0.9} />
          </mesh>
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 12) * Math.PI * 2]} position={[0, 0, 0]}>
            <planeGeometry args={[0.012, 3.7]} />
            <meshBasicMaterial color={glowColor(CYAN, 0.8)} toneMapped={false} transparent opacity={0.35} />
          </mesh>
        ))}
      </group>
      {/* projection beam, visible while a project sits on the table */}
      <mesh position={[0, top + 0.9, 0]}>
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
}: {
  project: PanelProject;
  index: number;
  selected: boolean;
  anySelected: boolean;
  dimmed: boolean;
  highlighted: boolean;
  onSelect: (slug: string) => void;
  showCone: boolean;
}) {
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
      ringMat.current.color.copy(highlighted ? EMBER_C : CYAN_C).multiplyScalar(k);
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
        <Html position={[0, PEDESTAL_HEIGHT + 0.12, 0.8]} center distanceFactor={13} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className={`lab-tag${front ? ' lab-tag--front' : ''}${anySelected ? ' is-away' : ''}`}>{project.title}</span>
        </Html>
      </group>

      {/* hologram, which travels to the holotable when selected */}
      <group ref={holo} position={home}>
        <group rotation={[0, facing, 0]}>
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

/* ---------------- tech highlight: faint lines between projects sharing a tech ---------------- */
function TechLines({ projects, highlighted, selected }: { projects: PanelProject[]; highlighted: string[]; selected: string | null }) {
  const points = useMemo(() => {
    return projects
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => highlighted.includes(p.slug))
      .map(({ p, i }) => (p.slug === selected ? TABLE_SPOT.clone() : pedestalPosition(p.slug, i).setY(HOLO_Y)));
  }, [projects, highlighted, selected]);

  if (points.length === 0) return null;
  const color = glowColor(EMBER, 1.6);
  if (points.length === 1) {
    const p = points[0];
    return (
      <mesh position={[p.x, 0.03, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.12, 48]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.7} />
      </mesh>
    );
  }
  const loop = points.length > 2 ? [...points, points[0]] : points;
  return <Line points={loop} color={color} lineWidth={1.4} dashed dashSize={0.25} gapSize={0.18} transparent opacity={0.65} toneMapped={false} />;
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
      <Html position={[0, 2.55, -0.3]} center distanceFactor={13} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className={`lab-tag lab-tag--front${open ? ' is-away' : ''}`}>About, résumé and contact</span>
      </Html>
    </group>
  );
}
