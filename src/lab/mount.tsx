import { createRoot } from 'react-dom/client';
import { Lab } from './Lab';
import type { LabData } from './types';
import './lab.css';

/** Mounts the 3D lab. Loaded with a dynamic import, so phones and the plain view never download it. */
export function mount(el: HTMLElement, data: LabData) {
  const root = createRoot(el);
  root.render(<Lab data={data} />);
  (window as unknown as { __pgLabRoot?: typeof root }).__pgLabRoot = root;
  return root;
}
