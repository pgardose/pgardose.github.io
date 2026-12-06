# pgardose.github.io

Portfolio of Pearl Kristian M. Gardose: a 3D holographic "lab" (React Three Fiber) with a flat fallback, built with Astro and deployed to GitHub Pages.

Both views project a chip die: projects are functional blocks on a floorplan, contact links are gold bond pads, technologies are pins that route traces to every project that uses them, and the cursor is a probe that x-rays the wiring.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # type-check + static build into dist/
npm run preview  # serve dist/
```

## Where things live

- `src/data/profile.ts`: name, headline, bio, About-page content and contact links. The résumé is the remaining **placeholder** (`resume: null`); drop the PDF in `public/` and set the path to show it everywhere.
- `src/content/projects/*.md`: one file per project. The frontmatter feeds the lab's holotable panels and the flat view; the Markdown body is the case-study page at `/projects/<slug>/`.
  - Add a demo video: put a compressed MP4/WebM in `public/media/` and set `video: /media/<file>.mp4`.
  - Add screenshots: put images in `src/assets/projects/<slug>/` and list them under `screenshots:`.
  - Floorplan layout comes from the frontmatter: the first `tier: front` project by `order` is the big core block, other front-tier projects are mid blocks, back-tier projects are peripherals.
- `src/data/tech.ts`: folds stack items into "nets" (for example `Gemini API` and `Gemini` are one net) so a tech pin finds every project. A stack item with no alias is its own net.
- `src/lib/wiring.ts`: the procedural wiring, used by the flat view's background canvas and the holotable's textures.
- `src/components/`: the flat view (`DieHero`, `WiringCanvas`, `Floorplan`, `DieZoom`, `Pipeline`) and the inner-page header.
- `src/lab/`: the 3D lab (scene, die, holograms, HUD). It is loaded with a dynamic import only when the browser gets the 3D view.
- Design tokens (wafer, substrate, trace, gold, oxide) live at the top of `src/styles/global.css`.

## Performance

The lab adapts to the device: drei's `PerformanceMonitor` lowers render resolution, MSAA, bloom detail and decorative effects when the frame rate drops, and raises them again when there is headroom. Software WebGL renderers start at the lightest setting. If a device is still too slow at the lightest setting, the lab offers the plain view.

Per tier: high has MSAA, full bloom, sparkles, the 1024px die textures and the probe's x-ray reveal; medium drops MSAA and halves the textures; low drops sparkles, light cones, the probe reveal and the animated route draw-on.

The flat view's wiring canvas runs one animation loop, caps DPR at 2, and pauses when the tab is hidden, the canvas is off screen or a project zoom covers it. Under reduced motion there are no pulses and no boot sequence.

To profile, open `/?labdebug` and the renderer state is available in the console as `window.__pgLab` (for example `__pgLab.gl.info`). Add `&labq=high`, `&labq=medium` or `&labq=low` to pin a quality tier.

## Fallback rules

The 3D lab runs on phones too, with its own layouts: portrait gets a compact header, swipeable project and tech rows, and a bottom sheet for project details; short landscape screens get a tightened desktop layout. The flat view is shown when `prefers-reduced-motion` is set, WebGL is missing or fails, or the visitor chose "Plain view" (remembered in localStorage).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml` (`withastro/action` + `actions/deploy-pages`). In the repo's Settings → Pages, Source must be **GitHub Actions**.
