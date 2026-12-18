import { isFinePointer } from './motion';

export function initHud(): () => void {
  const coordsEl = document.querySelector<HTMLElement>('[data-hud-coords]');
  const scrollEl = document.querySelector<HTMLElement>('[data-hud-scroll]');

  if (!coordsEl && !scrollEl) return () => {};

  const fine = isFinePointer();
  let pointerX = 0;
  let pointerY = 0;
  let coordsDirty = false;
  let scrollDirty = true;
  let rafId = 0;
  let lastCoords = coordsEl?.textContent ?? '';
  let lastScroll = scrollEl?.textContent ?? '';

  const formatPad = (value: number, width: number): string =>
    Math.max(0, Math.round(value)).toString().padStart(width, '0');

  const flush = () => {
    rafId = 0;

    if (coordsDirty && coordsEl && fine) {
      coordsDirty = false;
      const nextCoords = `X: ${formatPad(pointerX, 4)} // Y: ${formatPad(pointerY, 4)}`;
      if (nextCoords !== lastCoords) {
        coordsEl.textContent = nextCoords;
        lastCoords = nextCoords;
      }
    }

    if (scrollDirty && scrollEl) {
      scrollDirty = false;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const pct = Math.min(
        100,
        Math.max(0, Math.round((window.scrollY / maxScroll) * 100)),
      );
      const nextScroll = `${formatPad(pct, 2)}% // SCROLL`;
      if (nextScroll !== lastScroll) {
        scrollEl.textContent = nextScroll;
        lastScroll = nextScroll;
      }
    }
  };

  const scheduleFlush = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(flush);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!fine) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    coordsDirty = true;
    scheduleFlush();
  };

  const onScroll = () => {
    scrollDirty = true;
    scheduleFlush();
  };

  const onResize = () => {
    scrollDirty = true;
    scheduleFlush();
  };

  if (fine && coordsEl) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Initial sync
  flush();

  return () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
  };
}
