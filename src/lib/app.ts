import { initClipboard } from './clipboard';
import { initHud } from './hud';
import { initLenis } from './lenis';
import { initLollipopMount } from './lollipop/mount';
import { initMagneticAndSpotlights } from './magnetic';
import { initNav } from './nav';
import { initHeroEntrance, initScrollChoreography } from './scrollChoreography';

function boot(): void {
  const cleanups: Array<() => void> = [];

  cleanups.push(initLenis());
  cleanups.push(initNav());
  cleanups.push(initHud());
  cleanups.push(initClipboard());
  cleanups.push(initMagneticAndSpotlights());

  if (document.body.dataset.page === 'home') {
    cleanups.push(initHeroEntrance());
    cleanups.push(initLollipopMount());
    cleanups.push(initScrollChoreography());
  }

  window.addEventListener(
    'pagehide',
    () => {
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          // Ignore individual teardown errors on unload
        }
      }
    },
    { once: true },
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
