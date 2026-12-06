import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor, type CameraControls } from '@react-three/drei';
import { Scene, type Quality } from './Scene';
import * as THREE from 'three';
import { SHOT_HOME, SHOT_OVERVIEW, SHOT_START, SHOT_WORKSTATION, shotForSelected, type Shot } from './layout';
import type { LabData, PanelProject } from './types';
import { allNets } from '../data/tech';

/** Tech pins come from the same nets as the flat view's floorplan (src/data/tech.ts). */
const usesTech = (p: PanelProject, net: string) => p.nets.includes(net);

declare global {
  interface Window {
    __pgShowFlat?: (reason: string, remember: boolean) => void;
  }
}

function goFlat(reason: string, remember: boolean) {
  window.__pgShowFlat?.(reason, remember);
}

/** Software WebGL (no GPU): start at the lowest tier instead of waiting for the monitor. */
function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  try {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|basic render|llvmpipe|softpipe|software/i.test(name);
  } catch {
    return false;
  }
}

const MAX_DPR = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.75);
const MIN_DPR = 0.6;

type Layout = 'wide' | 'portrait' | 'landscape';

/** Phones in portrait get a bottom sheet; short landscape screens get a tighter desktop layout. */
function layoutFor(w: number, h: number): Layout {
  if (w <= 760 && h > w) return 'portrait';
  if (h <= 500) return 'landscape';
  return 'wide';
}

function useLayout(): Layout {
  const [layout, setLayout] = useState<Layout>(() => layoutFor(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const onResize = () => setLayout(layoutFor(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);
  return layout;
}

/** Portrait screens see far less sideways: widen the lens there. */
const FOV: Record<Layout, number> = { wide: 45, landscape: 45, portrait: 60 };

function LensRig({ layout }: { layout: Layout }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    camera.fov = FOV[layout];
    camera.updateProjectionMatrix();
  }, [camera, layout]);
  return null;
}

/**
 * Adapt a desktop camera shot to the screen: pull back on narrow screens, and in
 * portrait lower the view while a bottom sheet is open so the hologram sits above it.
 */
function frameShot(shot: Shot, layout: Layout, close: boolean, sheetOpen: boolean): Shot {
  const [p, t] = shot;
  if (layout === 'wide') return shot;
  const aspect = window.innerWidth / window.innerHeight;
  const k = layout === 'portrait' ? (close ? 1.35 : THREE.MathUtils.clamp(0.95 / aspect, 1, 2.1)) : 1.1;
  const pos = t.clone().add(p.clone().sub(t).multiplyScalar(k));
  const target = t.clone();
  if (layout === 'portrait' && sheetOpen) {
    pos.y -= 2.7;
    target.y -= 2.7;
  }
  return [pos, target];
}

const COARSE = typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches;

/** Profiling only: /?labdebug&labq=high|medium|low pins the quality tier. */
const FORCED: number | null = (() => {
  if (typeof location === 'undefined' || !location.search.includes('labdebug')) return null;
  const q = new URLSearchParams(location.search).get('labq');
  return q === 'high' ? 1 : q === 'medium' ? 0.5 : q === 'low' ? 0 : null;
})();

/** factor 0..1 from the PerformanceMonitor: 1 = full quality, 0 = lightest. */
function tierFor(factor: number): Quality {
  return factor >= 0.67 ? 'high' : factor >= 0.34 ? 'medium' : 'low';
}

export function Lab({ data }: { data: LabData }) {
  const { projects, profile } = data;
  const controls = useRef<CameraControls | null>(null);
  const [ready, setReady] = useState(false);
  // null until the renderer is known; then driven by the PerformanceMonitor
  const [startFactor, setStartFactor] = useState<number | null>(null);
  const [factor, setFactor] = useState(1);
  const [struggling, setStruggling] = useState(false);
  const [slowDismissed, setSlowDismissed] = useState(false);
  const quality = tierFor(factor);
  const dpr = Math.round((MIN_DPR + (MAX_DPR - MIN_DPR) * factor) * 100) / 100;
  const [introDone, setIntroDone] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [workstation, setWorkstation] = useState(false);
  const [tech, setTech] = useState<string | null>(null);
  const [pinnedTech, setPinnedTech] = useState<string | null>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const aboutHeading = useRef<HTMLHeadingElement>(null);
  const layout = useLayout();
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  /** close = a framed close-up (project on the table, workstation); sheet = a panel is open */
  const fly = useCallback((shot: Shot, smooth = true, close = false, sheet = false) => {
    const c = controls.current;
    if (!c) return Promise.resolve();
    const [p, t] = frameShot(shot, layoutRef.current, close, sheet);
    return c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, smooth);
  }, []);

  // Intro: sweep in from above the lab and settle on Orrery's hologram.
  useEffect(() => {
    if (!ready) return;
    const c = controls.current;
    if (!c) return;
    let cancelled = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    fly(SHOT_START, false);
    if (reduced) {
      fly(SHOT_HOME, false);
      setIntroDone(true);
      return;
    }
    c.smoothTime = 1.05;
    const id = requestAnimationFrame(() => {
      fly(SHOT_HOME, true).then(() => {
        if (!cancelled) setIntroDone(true);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [ready, fly]);

  // Skip the intro with a click or any key.
  useEffect(() => {
    if (!ready || introDone) return;
    const skip = () => {
      fly(SHOT_HOME, false);
      setIntroDone(true);
    };
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });
    return () => {
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [ready, introDone, fly]);

  useEffect(() => {
    if (introDone && controls.current) controls.current.smoothTime = 0.55;
  }, [introDone]);

  // Camera follows the selection.
  const firstRun = useRef(true);
  useEffect(() => {
    if (!ready || !introDone) return;
    if (firstRun.current) {
      firstRun.current = false;
      if (!selected && !workstation) return;
    }
    if (selected) {
      const i = projects.findIndex((p) => p.slug === selected);
      fly(shotForSelected(selected, i), true, true, true);
      requestAnimationFrame(() => panelHeading.current?.focus({ preventScroll: true }));
    } else if (workstation) {
      fly(SHOT_WORKSTATION, true, false, true);
      requestAnimationFrame(() => aboutHeading.current?.focus({ preventScroll: true }));
    } else {
      fly(SHOT_OVERVIEW);
    }
  }, [selected, workstation, ready, introDone, projects, fly, layout]);

  const select = useCallback(
    (slug: string) => {
      if (!introDone) {
        fly(SHOT_HOME, false);
        setIntroDone(true);
      }
      setWorkstation(false);
      // picking a project ends the tech route that led to it, so the old highlight doesn't linger
      setPinnedTech(null);
      setSelected((cur) => (cur === slug ? null : slug));
    },
    [introDone, fly],
  );
  const openWorkstation = useCallback(() => {
    setSelected(null);
    setWorkstation(true);
  }, []);
  const closeAll = useCallback(() => {
    setSelected(null);
    setWorkstation(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeAll]);

  const activeTech = tech ?? pinnedTech;
  const highlighted = useMemo(
    () => (activeTech ? projects.filter((p) => usesTech(p, activeTech)).map((p) => p.slug) : []),
    [activeTech, projects],
  );
  const current = projects.find((p) => p.slug === selected) ?? null;
  const nets = useMemo(() => allNets(projects), [projects]);
  // nets shared by two or more projects first; the rest behind a toggle
  const shared = useMemo(() => nets.filter((n) => projects.filter((p) => usesTech(p, n)).length > 1), [nets, projects]);
  const [allTech, setAllTech] = useState(false);
  const shownNets = allTech || layout !== 'wide' ? nets : shared.includes(pinnedTech ?? '') || !pinnedTech ? shared : [...shared, pinnedTech];

  return (
    <div className={`lab lab--${layout}${current || workstation ? ' has-sheet' : ''}`}>
      <CanvasBoundary>
        <Canvas
          className="lab-canvas"
          dpr={dpr}
          camera={{ fov: 45, near: 0.1, far: 120, position: SHOT_START[0].toArray() }}
          gl={{ powerPreference: 'high-performance', antialias: false }}
          aria-hidden="true"
          onCreated={(state) => {
            const { gl } = state;
            // ?labdebug exposes the renderer state for profiling in the console
            if (location.search.includes('labdebug')) (window as unknown as { __pgLab: unknown }).__pgLab = state;
            gl.domElement.addEventListener('webglcontextlost', () => goFlat('webgl-failed', false), { once: true });
            // software rendering starts lightest; phones and tablets start in the middle and adapt
            const start = FORCED ?? (isSoftwareRenderer(gl.getContext()) ? 0 : COARSE ? 0.5 : 1);
            setStartFactor(start);
            setFactor(start);
            setReady(true);
          }}
        >
          <LensRig layout={layout} />
          {startFactor !== null && FORCED === null && (
            <PerformanceMonitor
              factor={startFactor}
              step={0.25}
              ms={200}
              iterations={8}
              flipflops={6}
              onChange={({ factor }) => setFactor(factor)}
              onDecline={({ factor, fps }) => {
                if (factor <= 0 && fps < 24) setStruggling(true);
              }}
              // after repeated up/down swings, stay at the current level instead of oscillating
              onFallback={() => {}}
            />
          )}
          <Suspense fallback={null}>
            <Scene
              projects={projects}
              selected={selected}
              highlighted={highlighted}
              controlsRef={controls}
              workstationOpen={workstation}
              onSelect={select}
              onOpenWorkstation={openWorkstation}
              onBackgroundClick={closeAll}
              quality={quality}
            />
          </Suspense>
        </Canvas>
      </CanvasBoundary>

      {!ready && <p className="lab-boot">Powering up the lab</p>}

      <div className="hud">
        <nav className="hud-links" aria-label="Résumé and contact">
          <ul className="pads" ref={edgeFade}>
            {profile.links.map((l) => (
              <li key={l.key}>
                <a
                  className={`pad${l.placeholder ? ' is-placeholder' : ''}`}
                  href={l.href}
                  {...(l.external ? { target: '_blank', rel: 'noopener' } : {})}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <button type="button" className="btn hud-plain" onClick={() => goFlat('chosen', true)}>
            Plain view
          </button>
        </nav>

        {/* one flow column: the project list starts wherever the name block ends */}
        <div className="hud-side">
          <header className="hud-id">
            <h1 className="split-name hud-name">
              <span>{profile.nameLines[0]}</span> <span className="outline">{profile.nameLines[1]}</span>
            </h1>
            <p className="hud-headline">{profile.headline}</p>
            <p className="hud-tz">{profile.timezone}</p>
          </header>

          <nav className="hud-projects frame" aria-label="Projects">
            <h2 className="hud-h">Projects</h2>
            <div className="hud-scroll" ref={edgeFade}>
              <ul>
                {projects.map((p) => (
                  <li key={p.slug}>
                    <button
                      type="button"
                      className={`hud-project${p.tier === 'front' ? ' is-front' : ''}${highlighted.includes(p.slug) ? ' is-lit' : ''}`}
                      aria-pressed={selected === p.slug}
                      onClick={() => select(p.slug)}
                    >
                      <span className="hud-project-title">{p.title}</span>
                      <span className="hud-project-pitch">{shortPitch(p.pitch)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="hud-actions">
                <button type="button" className="btn" onClick={openWorkstation} aria-pressed={workstation}>
                  About me
                </button>
                <button type="button" className="btn" onClick={closeAll}>
                  Whole lab
                </button>
              </div>
            </div>
          </nav>
        </div>

        <div className="hud-tech frame">
          <p className="hud-tech-hint" id="tech-hint">
            Pick a technology to route it to every project that uses it
          </p>
          <ul className="chips" aria-describedby="tech-hint" ref={edgeFade}>
            {shownNets.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={pinnedTech === t}
                  // hover preview for mice only; on touch a tap pins the chip instead
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setTech(t)}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && setTech(null)}
                  onFocus={() => setTech(t)}
                  onBlur={() => setTech(null)}
                  onClick={() => setPinnedTech((cur) => (cur === t ? null : t))}
                >
                  {t}
                </button>
              </li>
            ))}
            {layout === 'wide' && shared.length < nets.length && (
              <li>
                <button type="button" className="chip chip--more" aria-expanded={allTech} onClick={() => setAllTech((v) => !v)}>
                  {allTech ? 'Fewer' : `All ${nets.length}`}
                </button>
              </li>
            )}
          </ul>
        </div>

        {current && <ProjectPanels key={current.slug} project={current} headingRef={panelHeading} onClose={closeAll} />}
        {workstation && <AboutPanel data={data} headingRef={aboutHeading} onClose={closeAll} />}

        {ready && !introDone && <p className="hud-skip">Click or press any key to skip the intro</p>}

        {struggling && !slowDismissed && (
          <div className="hud-slow frame frame--gold" role="status">
            <p>The 3D lab is running slowly on this device.</p>
            <p className="hud-panel-links">
              <button type="button" className="btn btn--gold" onClick={() => goFlat('chosen', true)}>
                Switch to plain view
              </button>
              <button type="button" className="btn" onClick={() => setSlowDismissed(true)}>
                Keep the lab
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Horizontal scrollers on phones: fade whichever edge has more content past it,
 * so a row that scrolls looks like it does. (React 19 ref callback with cleanup.)
 */
function edgeFade(el: HTMLElement | null) {
  if (!el) return;
  const update = () => {
    const more = el.scrollWidth - el.clientWidth;
    el.classList.toggle('fade-l', more > 2 && el.scrollLeft > 2);
    el.classList.toggle('fade-r', more > 2 && el.scrollLeft < more - 2);
  };
  update();
  el.addEventListener('scroll', update, { passive: true });
  const ro = new ResizeObserver(update);
  ro.observe(el);
  for (const child of el.children) ro.observe(child);
  return () => {
    el.removeEventListener('scroll', update);
    ro.disconnect();
  };
}

function shortPitch(s: string) {
  const cut = s.split(/[,.:;]/)[0];
  return cut.length > 64 ? cut.slice(0, 61).trimEnd() + '…' : cut;
}

function ProjectPanels({ project: p, headingRef, onClose }: { project: PanelProject; headingRef: React.RefObject<HTMLHeadingElement | null>; onClose: () => void }) {
  const updated = p.updated
    ? new Date(p.updated + 'T00:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : null;
  return (
    <section className="hud-panels" aria-labelledby="hud-panel-h">
      <div className="unfold">
        <div className="chamfer hud-panel hud-panel--lead">
          <button type="button" className="hud-close" onClick={onClose} aria-label={`Close ${p.title} and send it back`}>
            Close
          </button>
          <h2 id="hud-panel-h" ref={headingRef} tabIndex={-1}>
            {p.title}
          </h2>
          {p.status && (
            <p className="status">
              <span>
                {p.status}
                {updated && (
                  <>
                    , updated <time dateTime={p.updated}>{updated}</time>
                  </>
                )}
              </span>
            </p>
          )}
          <p className="hud-pitch">{p.pitch}</p>
          <Media project={p} />
        </div>
      </div>
      <div className="unfold unfold--late">
        <div className="frame hud-panel">
          <dl className="hud-facts">
            <div>
              <dt className="label">My role</dt>
              <dd>{p.role}</dd>
            </div>
            <div>
              <dt className="label">The hard part</dt>
              <dd>{p.hardPart}</dd>
            </div>
          </dl>
          <ul className="chips" aria-label="Stack">
            {p.stack.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
          <p className="hud-panel-links">
            {p.repo && (
              <a className="btn" href={p.repo} target="_blank" rel="noopener">
                Code on GitHub
              </a>
            )}
            {p.privateNote && <span className="private-note">{p.privateNote}</span>}
            <a className="btn btn--gold" href={p.caseUrl}>
              Read the case study
            </a>
            <a className="pad" href={p.contactHref}>
              Email me about this project
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

function Media({ project: p }: { project: PanelProject }) {
  if (p.video) {
    return <video className="media" src={p.video} poster={p.poster?.src} autoPlay muted loop playsInline controls aria-label={`${p.title} demo video`} />;
  }
  if (p.poster) {
    return <img className="media" src={p.poster.src} alt={p.poster.alt} width={p.poster.width} height={p.poster.height} decoding="async" />;
  }
  return <p className="media-none">No screenshots of {p.title} on this site.</p>;
}

function AboutPanel({ data, headingRef, onClose }: { data: LabData; headingRef: React.RefObject<HTMLHeadingElement | null>; onClose: () => void }) {
  const { profile } = data;
  return (
    <section className="hud-panels" aria-labelledby="hud-about-h">
      <div className="unfold">
        <div className="chamfer hud-panel hud-panel--lead">
          <button type="button" className="hud-close" onClick={onClose} aria-label="Close the workstation">
            Close
          </button>
          <h2 id="hud-about-h" ref={headingRef} tabIndex={-1}>
            About me
          </h2>
          {profile.bio ? <p className="hud-pitch">{profile.bio}</p> : <p className="placeholder">Placeholder: a 2–3 line bio goes here.</p>}
          <p>
            {profile.role}, based in the {profile.location}.
          </p>
          <p>{profile.aiStatement}</p>
          <dl className="hud-facts">
            <div>
              <dt className="label">Looking for</dt>
              <dd>{profile.openTo}</dd>
            </div>
            <div>
              <dt className="label">Time zone</dt>
              <dd>{profile.timezone}</dd>
            </div>
            <div>
              <dt className="label">Certification</dt>
              <dd>{profile.certification}</dd>
            </div>
          </dl>
          <p className="hud-panel-links">
            {profile.links.map((l) => (
              <a
                key={l.key}
                className={`pad${l.placeholder ? ' is-placeholder' : ''}`}
                href={l.href}
                {...(l.external ? { target: '_blank', rel: 'noopener' } : {})}
              >
                {l.label}
              </a>
            ))}
          </p>
          <p>
            <a href="/about/">Read the full About page</a>
          </p>
        </div>
      </div>
    </section>
  );
}

/** If WebGL or the scene throws, fall back to the flat view (not remembered). */
class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    goFlat('webgl-failed', false);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
