import { gsap, isFinePointer, prefersReducedMotion } from './motion';

export function initMagneticAndSpotlights(): () => void {
  if (!isFinePointer()) return () => {};

  const cleanups: Array<() => void> = [];
  const reduced = prefersReducedMotion();

  if (!reduced) {
    const magneticTargets = document.querySelectorAll<HTMLElement>('[data-magnetic]');
    for (const el of magneticTargets) {
      const strength = Math.min(8, Number(el.dataset.magneticStrength ?? 8));
      const xTo = gsap.quickTo(el, 'x', { duration: 0.28, ease: 'power2.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.28, ease: 'power2.out' });

      const onMove = (event: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const relX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const relY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        xTo(gsap.utils.clamp(-strength, strength, relX * strength));
        yTo(gsap.utils.clamp(-strength, strength, relY * strength));
      };

      const onLeave = () => {
        gsap.to(el, {
          x: 0,
          y: 0,
          duration: 0.36,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      };

      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave);

      cleanups.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        gsap.set(el, { clearProps: 'transform' });
      });
    }
  }

  const spotlights = document.querySelectorAll<HTMLElement>('.spotlight');
  for (const el of spotlights) {
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      el.style.setProperty('--my', `${event.clientY - rect.top}px`);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove);
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
