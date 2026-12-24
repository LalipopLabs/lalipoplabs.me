import Lenis from 'lenis';
import { gsap, prefersReducedMotion, registerMotionPlugins, ScrollTrigger } from './motion';

let lenisInstance: Lenis | null = null;
let tickerCallback: ((time: number) => void) | null = null;
let scrollLockCount = 0;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

type AnchorResolver = (hashId: string) => number | null;
let anchorResolver: AnchorResolver | null = null;

/**
 * Registers a custom scroll-top resolver for hash anchors (used on the homepage
 * so `#rules` lands immediately at the post-wipe Paper Light position).
 */
export function setAnchorResolver(resolver: AnchorResolver | null): void {
  anchorResolver = resolver;
}

export function initLenis(): () => void {
  registerMotionPlugins();
  ScrollTrigger.config({ ignoreMobileResize: true });

  const reduced = prefersReducedMotion();
  let disposed = false;

  if (!reduced && !lenisInstance) {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    lenisInstance = lenis;
    tickerCallback = onTick;
  }

  const handleAnchorClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest<HTMLAnchorElement>('a[href*="#"]');
    if (!anchor) return;

    const rawHref = anchor.getAttribute('href');
    if (!rawHref) return;

    let url: URL;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch {
      return;
    }

    if (url.pathname !== window.location.pathname || !url.hash) return;

    const hashId = decodeURIComponent(url.hash.slice(1));
    const dest =
      hashId === 'top'
        ? document.documentElement
        : document.getElementById(hashId);
    if (!dest) return;

    event.preventDefault();
    const resolvedTop = anchorResolver?.(hashId) ?? null;

    if (resolvedTop !== null) {
      if (lenisInstance && !prefersReducedMotion()) {
        lenisInstance.scrollTo(Math.max(0, resolvedTop), {
          immediate: hashId === 'rules',
          duration: hashId === 'rules' ? 0 : 1.05,
        });
      } else {
        window.scrollTo({
          top: Math.max(0, resolvedTop),
          behavior: hashId === 'rules' || prefersReducedMotion() ? 'auto' : 'smooth',
        });
      }
      if (window.location.hash !== url.hash) {
        history.pushState(null, '', url.hash);
      }
      return;
    }

    const offset = hashId === 'top' ? 0 : -96;

    if (lenisInstance && !prefersReducedMotion()) {
      lenisInstance.scrollTo(dest, {
        offset,
        duration: 1.05,
      });
    } else {
      const top =
        hashId === 'top'
          ? 0
          : dest.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }

    if (window.location.hash !== url.hash) {
      history.pushState(null, '', url.hash);
    }
  };

  document.addEventListener('click', handleAnchorClick);

  document.fonts.ready.then(() => {
    if (!disposed) {
      ScrollTrigger.refresh();
    }
  });

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    document.removeEventListener('click', handleAnchorClick);

    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback);
      tickerCallback = null;
    }
    if (lenisInstance) {
      lenisInstance.destroy();
      lenisInstance = null;
    }
    scrollLockCount = 0;
    document.documentElement.style.overflow = '';
  };

  window.addEventListener('pagehide', cleanup, { once: true });
  return cleanup;
}

export function lockScroll(): void {
  scrollLockCount += 1;
  if (scrollLockCount === 1) {
    lenisInstance?.stop();
    document.documentElement.style.overflow = 'hidden';
  }
}

export function unlockScroll(): void {
  if (scrollLockCount === 0) return;
  scrollLockCount -= 1;
  if (scrollLockCount === 0) {
    document.documentElement.style.overflow = '';
    lenisInstance?.start();
  }
}
