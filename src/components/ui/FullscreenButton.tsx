import { useEffect, useState } from 'react';
import { emit } from '../../game/events.ts';

type Doc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type El = HTMLElement & { webkitRequestFullscreen?: () => void };

const root = () => document.documentElement as El;
const current = () => document.fullscreenElement ?? (document as Doc).webkitFullscreenElement ?? null;
const supported = () => !!(root().requestFullscreen || root().webkitRequestFullscreen);
/** Opened from the home screen, so the browser bars are already gone. */
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const iPhone = () => /iPhone|iPod/.test(navigator.userAgent);

function toggle() {
  const d = document as Doc, el = root();
  if (current()) { if (d.exitFullscreen) void d.exitFullscreen(); else d.webkitExitFullscreen?.(); return; }
  if (el.requestFullscreen) void el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  else el.webkitRequestFullscreen?.();
}

/**
 * Full screen on and off. iPhone browsers do not let a web page do this, so there the button
 * explains how to get the same thing from the home screen.
 */
export function FullscreenButton({ wide }: { wide?: boolean }) {
  const [full, setFull] = useState(() => !!current());
  useEffect(() => {
    const sync = () => setFull(!!current());
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
    return () => { document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync); };
  }, []);
  if (installed() || (!supported() && !iPhone())) return null;
  const label = full ? 'Exit full screen' : 'Full screen';
  const press = () => {
    emit({ t: 'click' });
    if (supported()) toggle();
    else emit({ t: 'toast', icon: '📲', title: 'Full screen on iPhone', sub: 'Tap Share, then Add to Home Screen' });
  };
  return (
    <button className={`btn ${wide ? '' : 'round'}`} aria-label={label} onClick={press} data-fullscreen>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} />
      </svg>
      {wide && label}
    </button>
  );
}
