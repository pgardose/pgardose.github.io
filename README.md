# pgardose.github.io

Portfolio of Pearl Kristian M. Gardose: a 3D holographic "lab" (React Three Fiber) with a flat fallback, built with Astro and deployed to GitHub Pages.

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
- `src/lab/`: the 3D lab (scene, holograms, HUD). It is loaded with a dynamic import only when the browser gets the 3D view.

## Performance

The lab adapts to the device: drei's `PerformanceMonitor` lowers render resolution, MSAA, bloom detail and decorative effects when the frame rate drops, and raises them again when there is headroom. Software WebGL renderers start at the lightest setting. If a device is still too slow at the lightest setting, the lab offers the plain view.

To profile, open `/?labdebug` and the renderer state is available in the console as `window.__pgLab` (for example `__pgLab.gl.info`).

## Fallback rules

The 3D lab runs on phones too, with its own layouts: portrait gets a compact header, swipeable project and tech rows, and a bottom sheet for project details; short landscape screens get a tightened desktop layout. The flat view is shown when `prefers-reduced-motion` is set, WebGL is missing or fails, or the visitor chose "Plain view" (remembered in localStorage).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml` (`withastro/action` + `actions/deploy-pages`). In the repo's Settings → Pages, Source must be **GitHub Actions**.
