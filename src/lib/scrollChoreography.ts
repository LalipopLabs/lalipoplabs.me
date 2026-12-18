import { lollipopState, resetLollipopState } from './lollipopState';
import {
  gsap,
  prefersReducedMotion,
  registerMotionPlugins,
  scrambleOnce,
  ScrollTrigger,
  splitReveal,
} from './motion';

export function initHeroEntrance(): () => void {
  registerMotionPlugins();
  const eyebrow = document.querySelector<HTMLElement>('[data-hero-eyebrow]');
  const title = document.querySelector<HTMLElement>('[data-hero-title]');
  const fades = document.querySelectorAll<HTMLElement>('[data-hero-fade]');

  if (prefersReducedMotion()) {
    document.documentElement.classList.remove('motion-ready');
    if (eyebrow) eyebrow.style.opacity = '1';
    if (title) title.style.opacity = '1';
    fades.forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
    return () => {};
  }

  const cleanups: Array<() => void> = [];

  if (eyebrow) {
    const t = scrambleOnce(eyebrow, undefined, { duration: 0.34, delay: 0.06 });
    if (t) cleanups.push(() => t.kill());
  }

  if (title) {
    const revertSplit = splitReveal(title, {
      duration: 0.9,
      stagger: 0.08,
      ease: 'power4.out',
      delay: 0.04,
    });
    cleanups.push(revertSplit);
  }

  if (fades.length) {
    const fadeTween = gsap.fromTo(
      fades,
      { opacity: 0, y: 14 },
      {
        opacity: 1,
        y: 0,
        duration: 0.72,
        stagger: 0.07,
        delay: 0.24,
        ease: 'power3.out',
        clearProps: 'transform',
      },
    );
    cleanups.push(() => fadeTween.kill());
  }

  document.documentElement.classList.remove('motion-ready');

  return () => {
    for (const fn of cleanups) fn();
  };
}

export function initScrollChoreography(): () => void {
  registerMotionPlugins();
  resetLollipopState();

  if (prefersReducedMotion()) {
    return () => {};
  }

  const hero = document.getElementById('hero');
  const tabcrate = document.getElementById('tabcrate');
  if (!hero || !tabcrate) return () => {};

  const mm = gsap.matchMedia();

  // Desktop (>= 900px): Right hero crystal -> smooth glide into Beat 01 + accent shift
  mm.add('(min-width: 900px)', () => {
    lollipopState.posX = 1.78;
    lollipopState.posY = -0.06;
    lollipopState.posZ = 0;
    lollipopState.rotX = 0.08;
    lollipopState.rotY = -0.34;
    lollipopState.rotZ = 0.04;
    lollipopState.scale = 1;
    lollipopState.glassOpacity = 1;
    lollipopState.wireOpacity = 0.34;
    lollipopState.accentMix = 0;
    lollipopState.scanlineOpacity = 0.2;
    lollipopState.scanlineProgress = 0.25;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: tabcrate,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.75,
        invalidateOnRefresh: true,
      },
    });

    // Phase A (Hero -> Beat 01 entry): glide across into TabCrate stage + shift to #82B4FF
    tl.to(lollipopState, {
      posX: -1.55,
      posY: 0.06,
      posZ: -0.35,
      rotX: 0.16,
      rotY: Math.PI * 0.78,
      rotZ: -0.1,
      scale: 0.94,
      glassOpacity: 0.85,
      wireOpacity: 0.48,
      accentMix: 1,
      scanlineOpacity: 0.35,
      scanlineProgress: 0.65,
      duration: 0.55,
    });

    // Phase B (Deep Beat 01 -> Beat 02 preview fade): verify low glassOpacity & hologram reveal
    tl.to(lollipopState, {
      posX: -1.25,
      posY: 0.12,
      posZ: -0.55,
      rotX: 0.2,
      rotY: Math.PI * 1.45,
      rotZ: -0.16,
      scale: 0.88,
      glassOpacity: 0.06,
      wireOpacity: 0.82,
      accentMix: 1,
      scanlineOpacity: 0.62,
      scanlineProgress: 1.0,
      duration: 0.45,
    });

    return () => {
      tl.kill();
    };
  });

  // Mobile (< 900px): Upper hero crystal -> compact centered glide + accent shift
  mm.add('(max-width: 899px)', () => {
    lollipopState.posX = 0;
    lollipopState.posY = 0.62;
    lollipopState.posZ = -0.3;
    lollipopState.rotX = 0.08;
    lollipopState.rotY = -0.3;
    lollipopState.rotZ = 0.03;
    lollipopState.scale = 0.54;
    lollipopState.glassOpacity = 1;
    lollipopState.wireOpacity = 0.36;
    lollipopState.accentMix = 0;
    lollipopState.scanlineOpacity = 0.22;
    lollipopState.scanlineProgress = 0.25;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: tabcrate,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.75,
        invalidateOnRefresh: true,
      },
    });

    tl.to(lollipopState, {
      posX: 0.42,
      posY: 0.35,
      posZ: -0.65,
      rotX: 0.15,
      rotY: Math.PI * 0.75,
      rotZ: -0.08,
      scale: 0.56,
      glassOpacity: 0.82,
      wireOpacity: 0.5,
      accentMix: 1,
      scanlineOpacity: 0.36,
      scanlineProgress: 0.65,
      duration: 0.55,
    });

    tl.to(lollipopState, {
      posX: 0.25,
      posY: 0.2,
      posZ: -0.8,
      rotX: 0.18,
      rotY: Math.PI * 1.4,
      rotZ: -0.14,
      scale: 0.52,
      glassOpacity: 0.06,
      wireOpacity: 0.8,
      accentMix: 1,
      scanlineOpacity: 0.6,
      scanlineProgress: 1.0,
      duration: 0.45,
    });

    return () => {
      tl.kill();
    };
  });

  // TabCrate Beat 01 accent cue element scramble on enter (if present)
  const beatLabel = tabcrate.querySelector<HTMLElement>('[data-beat-scramble]');
  let beatTrigger: ScrollTrigger | null = null;
  if (beatLabel) {
    beatTrigger = ScrollTrigger.create({
      trigger: tabcrate,
      start: 'top 72%',
      once: true,
      onEnter: () => {
        scrambleOnce(beatLabel, undefined, { duration: 0.34 });
      },
    });
  }

  return () => {
    beatTrigger?.kill();
    mm.revert();
    resetLollipopState();
  };
}
