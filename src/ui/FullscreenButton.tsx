import { useEffect, useRef, useState } from 'react';

type WebKitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type WebKitElement = HTMLElement & { webkitRequestFullscreen?: () => void };

export function FullscreenButton() {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');
  const timeout = useRef<number | undefined>(undefined);
  const doc = document as WebKitDocument;
  useEffect(() => {
    const sync = () => setActive(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    sync();
    doc.addEventListener('fullscreenchange', sync);
    doc.addEventListener('webkitfullscreenchange', sync);
    return () => {
      doc.removeEventListener('fullscreenchange', sync);
      doc.removeEventListener('webkitfullscreenchange', sync);
      window.clearTimeout(timeout.current);
    };
  }, [doc]);

  function showMessage() {
    const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    setMessage(appleTouch
      ? 'В Safari: «Поделиться» → «На экран Домой» → «Открыть как веб-приложение».'
      : 'Этот браузер не разрешил полноэкранный режим.');
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setMessage(''), 7500);
  }

  async function toggle() {
    const root = doc.documentElement as WebKitElement;
    try {
      if (doc.fullscreenElement && doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      else if (root.requestFullscreen && doc.fullscreenEnabled) await root.requestFullscreen();
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      else showMessage();
    } catch {
      showMessage();
    }
  }

  const label = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
  return <>
    <button className="hud-icon fullscreen-toggle" type="button" aria-label={label} aria-pressed={active} title={label} onClick={toggle}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true">
        <path d={active ? 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5' : 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5'} />
      </svg>
    </button>
    {message && <div className="fullscreen-message" role="status">{message}</div>}
  </>;
}
