import { getLenis, setAnchorResolver } from './lenis';
import {
  type LollipopState,
  type SiteTheme,
  lollipopState,
  lollipopTarget,
  notifyWipeNav,
  resetLollipopState,
  setLollipopRenderInRange,
  snapLollipopToTarget,
  wipeNavState,
} from './lollipopState';
import {
  gsap,
  prefersReducedMotion,
  registerMotionPlugins,
  scrambleOnce,
  ScrollTrigger,
  splitReveal,
} from './motion';

type LollipopPose = Omit<
  LollipopState,
  'introScale' | 'accentHex' | 'accentMix' | 'candyMix' | 'wipeProgress' | 'wipeActive' | 'wipeScreenX'
>;

const CAMERA_Z = 7.2;
const CAMERA_FOV_DEG = 36;
const HERO_HEAD_LOCAL_TOP_Y = 1.6104; // HEAD_CENTER_Y (0.86) + HEAD_RADIUS * 1.003 (0.7504)
const HERO_STICK_LOCAL_BOT_Y = -1.6211; // LOLLIPOP_METRICS.stickBottomY
const HERO_HEAD_PERSP_PAD = 0.08; // perspective tangent + idle bob safety pad in world units
const HERO_CROSS_LIFT_Y = 0.44; // high-arc upward lift (world units) so stick tip clears TabCrate top border
const HERO_CROSS_SCALE = 0.72; // refined breath mid-crossover so sphere threads cleanly between Hero CTAs and TabCrate
const HERO_CROSS_BANK_Z = -0.105; // ~6° graceful Z-axis bank sweeping stick left past TabCrate, leveling to 0°
const CONTACT_FLIP_DOWN_RATIO = 0.42; // light -> dark when scrolling down past 42% vh
const CONTACT_FLIP_UP_RATIO = 0.6; // dark -> light only when scrolling back up past 60% vh
const WIPE_SCREEN_START = 0.08;
const WIPE_SCREEN_CENTER = 0.5;
const WIPE_SCREEN_END = 1.12;
const WIPE_BASE_ROT_Y = Math.PI * 2; // neutral clean front-facing start before twirl
const WIPE_SCALE = 1.2; // tall wiper blade reaching cleanly to the bottom edge
const WIPE_POS_Y = -0.4; // balanced beneath navbar pill with full bottom reach
const WIPE_PIN_VH = 0.72; // crisp 72vh pin budget — eliminates dead air between Manifesto and Rule 01

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep01(t: number): number {
  const k = clamp01(t);
  return k * k * (3 - 2 * k);
}

function easeInOutCubic(t: number): number {
  const k = clamp01(t);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

/**
 * Smooth quadratic sweep passing through exact staging left (0.04),
 * exact screen center (0.50 at progress=0.50), and clean right exit (1.12).
 */
function wipeProgressToScreenX(progress: number): number {
  const p = clamp01(progress);
  return (
    WIPE_SCREEN_START * (1 - p) * (1 - 2 * p) +
    WIPE_SCREEN_CENTER * 4 * p * (1 - p) +
    WIPE_SCREEN_END * p * (2 * p - 1)
  );
}

function getVisibleHeightAtZ(z = 0): number {
  const fovRad = (CAMERA_FOV_DEG * Math.PI) / 180;
  return 2 * Math.tan(fovRad * 0.5) * Math.abs(CAMERA_Z - z);
}

function getVisibleWidthAtZ(z = 0): number {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return getVisibleHeightAtZ(z) * aspect;
}

function screenXToWorldX(screenX: number, z = 0): number {
  return (screenX - 0.5) * getVisibleWidthAtZ(z);
}

function worldYToScreenY(worldY: number, vh: number, z = 0): number {
  return vh * 0.5 - (worldY / getVisibleHeightAtZ(z)) * vh;
}

function lerpPose(a: LollipopPose, b: LollipopPose, t: number, posXT = t): void {
  const k = clamp01(t);
  const kx = clamp01(posXT);
  lollipopTarget.posX = a.posX + (b.posX - a.posX) * kx;
  lollipopTarget.posY = a.posY + (b.posY - a.posY) * k;
  lollipopTarget.posZ = a.posZ + (b.posZ - a.posZ) * k;
  lollipopTarget.rotX = a.rotX + (b.rotX - a.rotX) * k;
  lollipopTarget.rotY = a.rotY + (b.rotY - a.rotY) * k;
  lollipopTarget.rotZ = a.rotZ + (b.rotZ - a.rotZ) * k;
  lollipopTarget.scale = a.scale + (b.scale - a.scale) * k;
  lollipopTarget.glassOpacity = a.glassOpacity + (b.glassOpacity - a.glassOpacity) * k;
  lollipopTarget.wireOpacity = a.wireOpacity + (b.wireOpacity - a.wireOpacity) * k;
  const blend = a.blueMix + (b.blueMix - a.blueMix) * k;
  lollipopTarget.blueMix = blend;
  lollipopTarget.accentMix = blend;
  lollipopTarget.prismMix = a.prismMix + (b.prismMix - a.prismMix) * k;
  lollipopTarget.scanlineOpacity =
    a.scanlineOpacity + (b.scanlineOpacity - a.scanlineOpacity) * k;
  lollipopTarget.scanlineProgress =
    a.scanlineProgress + (b.scanlineProgress - a.scanlineProgress) * k;
  lollipopTarget.introOpacity = a.introOpacity + (b.introOpacity - a.introOpacity) * k;
  lollipopTarget.candyMix = 0;
  lollipopTarget.wipeActive = false;
}

function applyWipePose(progress: number): void {
  const p = clamp01(progress);
  const screenX = wipeProgressToScreenX(p);

  // Brisk Y-axis "finger-twirl" spanning 0.25 -> 0.75 (+2π eased spin)
  const twirlT = clamp01((p - 0.25) / (0.75 - 0.25));
  const easedTwirl = easeInOutCubic(twirlT);
  const rotY = WIPE_BASE_ROT_Y + easedTwirl * Math.PI * 2.0;

  // Tight mid-twirl swap (0.45 -> 0.55) synchronized with the 50% page inversion
  const swapT = clamp01((p - 0.45) / (0.55 - 0.45));
  const candyMix = smoothstep01(swapT);
  const scaleBeat = 1 + 0.045 * Math.sin(swapT * Math.PI);

  // Graceful fade-out insurance right at the final off-screen right exit (0.95 -> 1.0)
  const exitFade = p > 0.95 ? 1 - smoothstep01((p - 0.95) / 0.05) : 1;

  lollipopTarget.wipeActive = true;
  lollipopTarget.wipeProgress = p;
  lollipopTarget.wipeScreenX = screenX;
  lollipopTarget.posX = screenXToWorldX(screenX, 0);
  lollipopTarget.posY = WIPE_POS_Y;
  lollipopTarget.posZ = 0;
  lollipopTarget.rotX = 0;
  lollipopTarget.rotY = rotY;
  lollipopTarget.rotZ = 0;
  lollipopTarget.scale = WIPE_SCALE * scaleBeat;

  lollipopTarget.candyMix = candyMix;
  lollipopTarget.glassOpacity = 1 - candyMix;
  lollipopTarget.wireOpacity = 0.36 * (1 - candyMix);
  lollipopTarget.scanlineOpacity = 0.14 * (1 - candyMix);
  lollipopTarget.scanlineProgress = 0.5 + p * 0.6;
  lollipopTarget.blueMix = 0;
  lollipopTarget.accentMix = 0;
  lollipopTarget.prismMix = 0;
  lollipopTarget.introOpacity = exitFade;
}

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

  const reduced = prefersReducedMotion();
  const cleanups: Array<() => void> = [];

  const lollipopMount = document.getElementById('lollipop-mount');
  const setLollipopLayer = (above: boolean) => {
    if (!lollipopMount) return;
    const next = above ? 'above' : 'below';
    if (lollipopMount.dataset.layer !== next) {
      lollipopMount.dataset.layer = next;
    }
  };
  setLollipopLayer(false);

  const scrollIndicator = document.querySelector<HTMLElement>('[data-scroll-indicator]');
  const tabcrate = document.getElementById('tabcrate');
  const productAccent = tabcrate?.dataset.productAccent?.trim() || '#82B4FF';
  lollipopTarget.accentHex = productAccent;
  lollipopState.accentHex = productAccent;

  if (scrollIndicator) {
    const updateScrollIndicator = (scrollY = window.scrollY) => {
      const next = scrollY > 40 ? 'true' : 'false';
      if (scrollIndicator.dataset.scrolled !== next) {
        scrollIndicator.dataset.scrolled = next;
      }
    };
    const lenis = getLenis();
    const onLenisScroll = ({ scroll }: { scroll: number }) => updateScrollIndicator(scroll);
    const onWindowScroll = () => updateScrollIndicator(window.scrollY);

    lenis?.on('scroll', onLenisScroll);
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    updateScrollIndicator(window.scrollY);

    cleanups.push(() => {
      lenis?.off('scroll', onLenisScroll);
      window.removeEventListener('scroll', onWindowScroll);
    });
  }

  const heroCtaRow = document.querySelector<HTMLElement>('#hero [data-hero-fade]:has(a)');
  const productCard = document.querySelector<HTMLElement>('[data-product-card]');
  const whatsNext = document.querySelector<HTMLElement>('[data-whats-next]');
  const manifesto = document.getElementById('manifesto');
  const manifestoWords = document.querySelectorAll<HTMLElement>('[data-manifesto-word]');
  const manifestoRoseWords = Array.from(manifestoWords).filter(
    (el) => el.dataset.accent === 'rose',
  );
  const rulesPinWrap = document.getElementById('rules-pin-wrap');
  const rules = document.getElementById('rules');
  const rulesMist = document.getElementById('rules-mist');
  const rulesList = document.querySelector<HTMLElement>('[data-rules-list]');
  const rulesCurrent = document.querySelector<HTMLElement>('[data-rules-current]');
  const rulesProgressFill = document.querySelector<HTMLElement>('[data-rules-progress-fill]');
  const ruleRows = document.querySelectorAll<HTMLElement>('[data-rule-row]');
  const contact = document.getElementById('contact');
  const footer = document.querySelector<HTMLElement>('[data-footer]');
  const wordmark = document.querySelector<HTMLElement>('[data-wordmark]');
  const wordmarkRect = document.querySelector<SVGRectElement>('[data-wordmark-rect]');

  let isContactDark = false;
  const evaluateContactDark = (): boolean => {
    if (!contact) return false;
    const top = contact.getBoundingClientRect().top;
    const vh = Math.max(1, window.innerHeight);
    if (!isContactDark && top <= vh * CONTACT_FLIP_DOWN_RATIO) {
      isContactDark = true;
    } else if (isContactDark && top >= vh * CONTACT_FLIP_UP_RATIO) {
      isContactDark = false;
    }
    return isContactDark;
  };

  // Unified global theme writer for html/body, #rules, #contact, #footer, and silent <nav> sync.
  const applyGlobalTheme = (
    pageTheme: SiteTheme,
    surfaceTheme: SiteTheme = pageTheme,
    transitionMode: 'studio' | 'wipe' = 'studio',
  ) => {
    const root = document.documentElement;
    if (root.dataset.themeTransition !== transitionMode) {
      root.dataset.themeTransition = transitionMode;
    }
    if (root.dataset.siteTheme !== pageTheme) {
      root.dataset.siteTheme = pageTheme;
    }
    if (rules && rules.dataset.rulesTheme !== surfaceTheme) {
      rules.dataset.rulesTheme = surfaceTheme;
    }
    if (contact && contact.dataset.contactTheme !== surfaceTheme) {
      contact.dataset.contactTheme = surfaceTheme;
    }
    if (footer && footer.dataset.footerTheme !== surfaceTheme) {
      footer.dataset.footerTheme = surfaceTheme;
    }
    if (wipeNavState.theme !== pageTheme) {
      wipeNavState.theme = pageTheme;
      notifyWipeNav();
    }
  };

  const attachStaticContactFlipSync = (): (() => void) => {
    const sync = () => {
      if (evaluateContactDark()) {
        applyGlobalTheme('dark', 'dark', 'studio');
        return;
      }
      const inRulesZone = rules ? rules.getBoundingClientRect().top <= 48 : false;
      applyGlobalTheme(inRulesZone ? 'light' : 'dark', 'light', 'studio');
    };
    const lenis = getLenis();
    lenis?.on('scroll', sync);
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
    return () => {
      lenis?.off('scroll', sync);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      document.documentElement.dataset.siteTheme = 'dark';
      document.documentElement.dataset.themeTransition = 'studio';
    };
  };

  // ---------------------------------------------------------------------------
  // Reduced-motion static final states (still runs seamless footer flip)
  // ---------------------------------------------------------------------------
  if (reduced) {
    if (manifestoWords.length) {
      gsap.set(manifestoWords, { opacity: 1 });
    }
    if (manifestoRoseWords.length) {
      gsap.set(manifestoRoseWords, { color: '#f472b6' });
    }
    if (rulesProgressFill) {
      gsap.set(rulesProgressFill, { scaleX: 1, transformOrigin: 'left center' });
    }
    if (wordmarkRect) {
      wordmarkRect.setAttribute('width', '1200');
    }
    delete document.documentElement.dataset.themeInstant;
    cleanups.push(attachStaticContactFlipSync());
    return () => {
      setLollipopLayer(false);
      for (const fn of cleanups) fn();
    };
  }

  // ---------------------------------------------------------------------------
  // Beat 01: ProductCard + WhatsNext entrance, scramble & looping DrawSVG
  // ---------------------------------------------------------------------------
  if (tabcrate) {
    const beatLabel = tabcrate.querySelector<HTMLElement>('[data-beat-scramble]');
    if (beatLabel) {
      const t = ScrollTrigger.create({
        trigger: tabcrate,
        start: 'top 72%',
        once: true,
        onEnter: () => {
          scrambleOnce(beatLabel, undefined, { duration: 0.34 });
        },
      });
      cleanups.push(() => t.kill());
    }
  }

  if (productCard) {
    const cardTween = gsap.from(productCard, {
      opacity: 0,
      y: 20,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: productCard,
        start: 'top 86%',
        once: true,
      },
    });
    cleanups.push(() => cardTween.kill());
  }

  if (whatsNext) {
    const wnTween = gsap.from(whatsNext, {
      opacity: 0,
      y: 20,
      duration: 0.75,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: whatsNext,
        start: 'top 88%',
        once: true,
      },
    });
    cleanups.push(() => wnTween.kill());

    const shimmer = whatsNext.querySelector<HTMLElement>('[data-whats-next-shimmer]');
    if (shimmer) {
      const shimmerTrigger = ScrollTrigger.create({
        trigger: whatsNext,
        start: 'top 75%',
        once: true,
        onEnter: () => {
          gsap.fromTo(
            shimmer,
            { xPercent: -130, skewX: -14, opacity: 0 },
            {
              xPercent: 260,
              skewX: -14,
              opacity: 1,
              duration: 1.0,
              ease: 'power2.out',
              onComplete: () => {
                gsap.set(shimmer, { clearProps: 'transform,opacity' });
              },
            },
          );
        },
      });
      cleanups.push(() => shimmerTrigger.kill());
    }

    // Flake-style looping DrawSVG on [data-whats-next-mark]
    const mark = whatsNext.querySelector<HTMLElement>('[data-whats-next-mark]');
    if (mark) {
      const parts = ['stem', 'outer', 'ribs', 'inner']
        .map((part) => mark.querySelector<SVGPathElement>(`[data-draw-part="${part}"]`))
        .filter((el): el is SVGPathElement => Boolean(el));

      if (parts.length) {
        gsap.set(parts, { drawSVG: '0% 0%' });

        const drawLoop = gsap.timeline({ repeat: -1, paused: true });
        drawLoop
          .to(parts, {
            drawSVG: '0% 100%',
            duration: 1.2,
            stagger: 0.14,
            ease: 'power2.inOut',
          })
          .to({}, { duration: 2.0 })
          .to(parts, {
            drawSVG: '100% 100%',
            duration: 1.1,
            stagger: 0.12,
            ease: 'power2.inOut',
          })
          .to({}, { duration: 0.4 });

        const gate = ScrollTrigger.create({
          trigger: whatsNext,
          start: 'top 92%',
          end: 'bottom 8%',
          onEnter: () => drawLoop.play(),
          onEnterBack: () => drawLoop.play(),
          onLeave: () => drawLoop.pause(),
          onLeaveBack: () => drawLoop.pause(),
        });

        cleanups.push(() => {
          gate.kill();
          drawLoop.kill();
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Beat 02: Flake-Style Unpinned Manifesto Word-by-Word Luminance Scrub
  // ---------------------------------------------------------------------------
  if (manifesto && manifestoWords.length) {
    gsap.set(manifestoWords, { opacity: 0.2, color: '#ffffff' });

    const manTween = gsap.fromTo(
      manifestoWords,
      { opacity: 0.2, color: '#ffffff' },
      {
        opacity: 1,
        color: (_index: number, target: HTMLElement) =>
          target.dataset.accent === 'rose' ? '#f472b6' : '#ffffff',
        stagger: 0.03,
        duration: 0.25,
        ease: 'power1.out',
        scrollTrigger: {
          trigger: manifesto,
          start: 'top 78%',
          end: 'bottom 58%',
          scrub: 0.35,
          invalidateOnRefresh: true,
        },
      },
    );
    cleanups.push(() => manTween.kill());
  }

  // ---------------------------------------------------------------------------
  // Lollipop Choreography + Desktop Signature Mask Wipe (Dark -> Paper Light)
  // ---------------------------------------------------------------------------
  const mm = gsap.matchMedia();

  // Desktop (>= 768px) with reduced-motion off: Frosted-Veil Wipe + 50% Full-Page Inversion
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    if (!rulesPinWrap || !rules) return () => {};

    const desktopWide = () => window.innerWidth >= 900;

    // Shared desktop poses for Beats 00 -> 02 (continuous glide to left staging edge at 0.04)
    const getPoses = () => {
      const wide = desktopWide();
      return {
        hero: {
          posX: wide ? 1.75 : 1.35,
          posY: -0.05,
          posZ: 0,
          rotX: 0.08,
          rotY: -0.22,
          rotZ: 0.03,
          scale: wide ? 1.0 : 0.78,
          glassOpacity: 1.0,
          wireOpacity: 0.4,
          blueMix: 0,
          prismMix: 0,
          scanlineOpacity: 0.2,
          scanlineProgress: 0.35,
          introOpacity: 1,
        },
        beat01A: {
          posX: wide ? -1.86 : -1.55,
          posY: 0.08,
          posZ: 0.02,
          rotX: 0.1,
          rotY: Math.PI * 0.44,
          rotZ: 0,
          scale: wide ? 0.94 : 0.72,
          glassOpacity: 0.98,
          wireOpacity: 0.3,
          blueMix: 1,
          prismMix: 0,
          scanlineOpacity: 0.26,
          scanlineProgress: 0.48,
          introOpacity: 1,
        },
        beat01B: {
          posX: wide ? -1.82 : -1.5,
          posY: -0.04,
          posZ: 0.02,
          rotX: 0.12,
          rotY: Math.PI * 0.84,
          rotZ: 0.04,
          scale: wide ? 0.92 : 0.7,
          glassOpacity: 0.95,
          wireOpacity: 0.34,
          blueMix: 1,
          prismMix: 0,
          scanlineOpacity: 0.3,
          scanlineProgress: 0.68,
          introOpacity: 1,
        },
        beat02Mid: {
          posX: wide ? -1.86 : -1.55,
          posY: 0.04,
          posZ: 0.02,
          rotX: 0.1,
          rotY: Math.PI * 1.18,
          rotZ: -0.02,
          scale: wide ? 0.92 : 0.7,
          glassOpacity: 0.45,
          wireOpacity: 0.72,
          blueMix: 0,
          prismMix: 0,
          scanlineOpacity: 0.46,
          scanlineProgress: 0.3,
          introOpacity: 1,
        },
        beat02End: {
          posX: wide ? -1.84 : -1.55,
          posY: 0.02,
          posZ: 0.02,
          rotX: 0.14,
          rotY: Math.PI * 1.85,
          rotZ: 0.05,
          scale: wide ? 0.94 : 0.74,
          glassOpacity: 0.18,
          wireOpacity: 0.92,
          blueMix: 0,
          prismMix: 0,
          scanlineOpacity: 0.72,
          scanlineProgress: 1.3,
          introOpacity: 1,
        },
        wipeEntry: {
          posX: screenXToWorldX(WIPE_SCREEN_START, 0),
          posY: WIPE_POS_Y,
          posZ: 0,
          rotX: 0,
          rotY: WIPE_BASE_ROT_Y,
          rotZ: 0,
          scale: WIPE_SCALE,
          glassOpacity: 1.0,
          wireOpacity: 0.36,
          blueMix: 0,
          prismMix: 0,
          scanlineOpacity: 0.14,
          scanlineProgress: 0.5,
          introOpacity: 1,
        },
      };
    };

    const anchors = {
      y0: 0,
      arcStart: 0,
      crossStart: 1,
      corridorIn: 2,
      corridorOut: 3,
      crossEnd: 4,
      y1A: 5,
      y1B: 6,
      y2Mid: 7,
      y2End: 8,
      wipeStart: 9,
      wipeEnd: 10,
      liftStart: 11,
    };

    let poses = getPoses();
    let crossLiftY = HERO_CROSS_LIFT_Y;
    let crossScale = HERO_CROSS_SCALE;
    let crossBankZ = HERO_CROSS_BANK_Z;
    let corridorPosX = 0;
    let wipePinTrigger: ScrollTrigger | null = null;
    let masterTrigger: ScrollTrigger | null = null;

    const applyRulesVeil = (progress: number, isBefore: boolean): SiteTheme => {
      const p = clamp01(progress);
      const isLight = p >= 0.5;
      const wipeTheme: SiteTheme = isLight ? 'light' : 'dark';

      if (rulesMist && rulesMist.dataset.wipePhase !== wipeTheme) {
        rulesMist.dataset.wipePhase = wipeTheme;
      }

      if (isBefore) {
        // Completely veiled before the wipe engages — zero seam or un-misted flash
        rules.style.setProperty('--wipe-x', '0%');
        rules.style.setProperty('--wipe-mist-opacity', '1');
        rules.style.setProperty('--wipe-shimmer-opacity', '0');
        rules.dataset.wipeDone = 'false';
        return 'dark';
      }

      const screenX = wipeProgressToScreenX(p);
      rules.style.setProperty('--wipe-x', `${(screenX * 100).toFixed(3)}%`);

      // Shimmer softly fades in near 0% and fades out cleanly near 100%
      const shimmerIn = smoothstep01(p / 0.08);
      const shimmerOut = p > 0.88 ? 1 - smoothstep01((p - 0.88) / 0.12) : 1;
      rules.style.setProperty('--wipe-shimmer-opacity', (shimmerIn * shimmerOut).toFixed(3));

      // Mist fades out cleanly over the final right-exit stretch (0.94 -> 1.0)
      const mistOpacity = p > 0.94 ? 1 - smoothstep01((p - 0.94) / 0.06) : 1;
      rules.style.setProperty('--wipe-mist-opacity', mistOpacity.toFixed(3));

      const done = p >= 0.999 ? 'true' : 'false';
      if (rules.dataset.wipeDone !== done) {
        rules.dataset.wipeDone = done;
      }

      return wipeTheme;
    };

    const syncPinSpacerHeight = () => {
      const pinPx = Math.round(Math.max(1, window.innerHeight) * WIPE_PIN_VH);
      // Use minHeight (NOT paddingBottom) so #rules-pin-wrap's sticky *content box*
      // equals rulesH + pinPx — #rules sticks cleanly at top: 0 for exact pinPx travel
      // with zero void above or below.
      const rulesH = Math.ceil(rules.getBoundingClientRect().height);
      rulesPinWrap.style.paddingTop = '0px';
      rulesPinWrap.style.paddingBottom = '0px';
      rulesPinWrap.style.minHeight = `${rulesH + pinPx}px`;
      return pinPx;
    };

    const measureAnchors = () => {
      const pinPx = syncPinSpacerHeight();
      poses = getPoses();

      const vh = Math.max(1, window.innerHeight);
      const sy = window.scrollY;
      const docTop = (el: Element | null, fallback: number) =>
        el ? el.getBoundingClientRect().top + sy : fallback;
      const docBottom = (el: Element | null, fallback: number) =>
        el ? el.getBoundingClientRect().bottom + sy : fallback;

      // Use offsetTop relative to #hero / #tabcrate so entrance translateY(20px) never skews anchors
      const heroCtaBottom = heroCtaRow
        ? docTop(heroCtaRow.offsetParent as Element | null, 0) +
          heroCtaRow.offsetTop +
          heroCtaRow.offsetHeight
        : vh * 0.78;
      const pcTop = productCard
        ? docTop(productCard.offsetParent as Element | null, 0) + productCard.offsetTop
        : vh * 1.1;
      const wnTop = docTop(whatsNext, pcTop + vh * 0.65);
      const manTop = docTop(manifesto, wnTop + vh * 0.55);
      const manBot = docBottom(manifesto, manTop + vh * 0.95);
      const wrapTop = docTop(rulesPinWrap, manBot);

      // Compute the open vertical corridor between Hero's CTA row right edge and TabCrate's left edge
      // so the lollipop clears BOTH Hero CTAs and TabCrate's top border with zero overlap.
      const wide = desktopWide();
      const vw = Math.max(1, window.innerWidth);
      const ctaItems = heroCtaRow
        ? Array.from(heroCtaRow.querySelectorAll<HTMLElement>('a, button'))
        : [];
      const heroCtaRight = ctaItems.length
        ? Math.max(...ctaItems.map((el) => el.getBoundingClientRect().right))
        : vw * 0.31;
      const pcRect = productCard?.getBoundingClientRect();
      const pcLeft = pcRect ? pcRect.left : vw * 0.44;
      const corridorCenterPx = (heroCtaRight + pcLeft) * 0.5;
      const corridorWidthPx = Math.max(0, pcLeft - heroCtaRight);

      crossLiftY = wide ? HERO_CROSS_LIFT_Y : 0.3;
      const pxPerUnit = vh / getVisibleHeightAtZ(0);
      const headDiamAt1 = HERO_HEAD_LOCAL_TOP_Y * 0.94 * pxPerUnit;
      const fitScale =
        wide && corridorWidthPx > 60
          ? Math.min(HERO_CROSS_SCALE, Math.max(0.62, (corridorWidthPx - 16) / headDiamAt1))
          : Math.min(poses.hero.scale, poses.beat01A.scale) * 0.88;
      crossScale = fitScale;
      crossBankZ = wide ? HERO_CROSS_BANK_Z : -0.095;
      corridorPosX = screenXToWorldX(corridorCenterPx / vw, 0);

      const peakBaseY = (poses.hero.posY + poses.beat01A.posY) * 0.5;
      const liftedHeadTopWorldY =
        peakBaseY + crossLiftY + (HERO_HEAD_LOCAL_TOP_Y + HERO_HEAD_PERSP_PAD) * crossScale;
      const liftedHeadTopPx = worldYToScreenY(liftedHeadTopWorldY, vh);

      const stickBotWorldY =
        peakBaseY + crossLiftY + HERO_STICK_LOCAL_BOT_Y * crossScale;
      const stickBotPx = worldYToScreenY(stickBotWorldY, vh);

      // Phase 1 (crossStart -> corridorIn): sweep left from Hero right side into the corridor
      // while the lifted stick tip stays cleanly above TabCrate's top border.
      const maxCorridorIn = Math.max(180, pcTop - stickBotPx - 16);
      const corridorIn = Math.min(390, maxCorridorIn);
      const crossStart = Math.max(1, corridorIn - 165);
      // Phase 2 (corridorIn -> corridorOut): hold X inside the open corridor until Hero CTAs
      // scroll completely above the lollipop head.
      const heroClearY = Math.max(corridorIn, heroCtaBottom - liftedHeadTopPx + 14);
      const corridorOut = Math.max(corridorIn, heroClearY);
      // Phase 3 (corridorOut -> crossEnd): glide the final leg left into Beat 01A.
      const crossEnd = corridorOut + 125;
      const arcStart = Math.max(0, crossStart - Math.min(160, vh * 0.2));

      anchors.y0 = 0;
      anchors.arcStart = arcStart;
      anchors.crossStart = crossStart;
      anchors.corridorIn = corridorIn;
      anchors.corridorOut = corridorOut;
      anchors.crossEnd = crossEnd;
      anchors.y1A = Math.max(crossEnd + 1, pcTop - vh * 0.14);
      anchors.y1B = Math.max(anchors.y1A + 1, wnTop - vh * 0.48);
      anchors.y2Mid = Math.max(anchors.y1B + 1, manTop - vh * 0.34);
      // Begin the continuous left-edge staging glide close to #rules entry so zero dead mist pause occurs
      anchors.y2End = Math.max(anchors.y2Mid + 1, wrapTop - vh * 0.42);
      anchors.wipeStart = Math.max(anchors.y2End + 1, wrapTop);
      anchors.wipeEnd = anchors.wipeStart + pinPx;
      // Lift #lollipop-root above #rules BEFORE #rules enters the viewport
      // so the opaque #rules surface NEVER slices the bottom half of the lollipop.
      anchors.liftStart = Math.max(0, wrapTop - vh - 40);
    };

    const evaluate = (scrollPos?: number) => {
      const y = Math.max(0, scrollPos ?? masterTrigger?.scroll() ?? window.scrollY);
      const {
        y0,
        arcStart,
        crossStart,
        corridorIn,
        corridorOut,
        crossEnd,
        y1A,
        y1B,
        y2Mid,
        y2End,
        wipeStart,
        wipeEnd,
        liftStart,
      } = anchors;

      // Sync frosted veil + unified global theme (#rules, #footer, html/body, silent <nav>)
      let wipeTheme: SiteTheme = 'dark';
      if (y < wipeStart) {
        wipeTheme = applyRulesVeil(0, true);
        wipeNavState.pinActive = false;
        wipeNavState.wipeProgress = 0;
      } else if (y >= wipeEnd) {
        wipeTheme = applyRulesVeil(1, false);
        wipeNavState.pinActive = false;
        wipeNavState.wipeProgress = 1;
      } else {
        const wp = clamp01((y - wipeStart) / Math.max(1, wipeEnd - wipeStart));
        wipeTheme = applyRulesVeil(wp, false);
        wipeNavState.pinActive = true;
        wipeNavState.wipeProgress = wp;
      }

      // Studio-dim global Light -> Dark inversion anchored to #contact with hysteresis deadband
      const inWipePin = y >= wipeStart && y < wipeEnd;
      const transitionMode = inWipePin ? 'wipe' : 'studio';
      const globalTheme: SiteTheme =
        wipeTheme === 'light' && !evaluateContactDark() ? 'light' : 'dark';
      applyGlobalTheme(globalTheme, globalTheme, transitionMode);

      // Layer elevation: lifted well BEFORE #rules enters the viewport, cleanly below <nav> (z-40)
      const shouldElevate = y >= liftStart && y < wipeEnd + 20;
      setLollipopLayer(shouldElevate);

      // Pause WebGL render loop cleanly once the lollipop exits past the wipe
      setLollipopRenderInRange(y < wipeEnd + 20);

      // Post-wipe: cleanly exited off-screen right — ZERO boomerang back across #rules
      if (y >= wipeEnd) {
        lollipopTarget.wipeActive = false;
        lollipopTarget.wipeProgress = 1;
        lollipopTarget.wipeScreenX = WIPE_SCREEN_END;
        lollipopTarget.posX = screenXToWorldX(WIPE_SCREEN_END, 0);
        lollipopTarget.posY = WIPE_POS_Y;
        lollipopTarget.posZ = 0;
        lollipopTarget.rotX = 0;
        lollipopTarget.rotY = WIPE_BASE_ROT_Y + Math.PI * 2.0;
        lollipopTarget.rotZ = 0;
        lollipopTarget.scale = WIPE_SCALE;
        lollipopTarget.candyMix = 1;
        lollipopTarget.glassOpacity = 0;
        lollipopTarget.wireOpacity = 0;
        lollipopTarget.scanlineOpacity = 0;
        lollipopTarget.introOpacity = 0;
        return;
      }

      if (y >= wipeStart) {
        const p = clamp01((y - wipeStart) / Math.max(1, wipeEnd - wipeStart));
        applyWipePose(p);
        return;
      }

      if (y >= y2End) {
        // Keep forward momentum all the way into the wipe sweep with zero plateau pause
        const t = clamp01((y - y2End) / Math.max(1, wipeStart - y2End));
        lerpPose(poses.beat02End, poses.wipeEntry, t * 0.72 + t * t * 0.28);
      } else if (y >= y2Mid) {
        const t = (y - y2Mid) / Math.max(1, y2End - y2Mid);
        lerpPose(poses.beat02Mid, poses.beat02End, t);
      } else if (y >= y1B) {
        const t = (y - y1B) / Math.max(1, y2Mid - y1B);
        lerpPose(poses.beat01B, poses.beat02Mid, t);
      } else if (y >= y1A) {
        const t = (y - y1A) / Math.max(1, y1B - y1A);
        lerpPose(poses.beat01A, poses.beat01B, t);
      } else {
        const t = clamp01((y - y0) / Math.max(1, y1A - y0));

        // High-arc parabolic upward lift + scale breath while threading the corridor
        // between Hero CTAs and TabCrate, then easing cleanly into Beat 01A.
        let arcK = 0;
        if (y > arcStart && y < y1A) {
          if (y <= crossStart) {
            const u = clamp01((y - arcStart) / Math.max(1, crossStart - arcStart));
            arcK = Math.sin(u * Math.PI * 0.5) ** 2;
          } else if (y <= corridorOut) {
            arcK = 1;
          } else {
            const u = clamp01((y - corridorOut) / Math.max(1, y1A - corridorOut));
            arcK = Math.cos(u * Math.PI * 0.5) ** 2;
          }
        }

        // Compute horizontal X across the 3-part corridor path (Hero right -> corridor -> Beat 01A)
        let targetX = poses.hero.posX;
        let bankK = 0;
        if (y <= crossStart) {
          targetX = poses.hero.posX;
        } else if (y <= corridorIn) {
          const u = smoothstep01((y - crossStart) / Math.max(1, corridorIn - crossStart));
          targetX = poses.hero.posX + (corridorPosX - poses.hero.posX) * u;
          bankK = Math.sin(u * Math.PI) * 0.7;
        } else if (y <= corridorOut) {
          targetX = corridorPosX;
        } else if (y <= crossEnd) {
          const u = smoothstep01((y - corridorOut) / Math.max(1, crossEnd - corridorOut));
          targetX = corridorPosX + (poses.beat01A.posX - corridorPosX) * u;
          bankK = Math.sin(u * Math.PI) * 0.5;
        } else {
          targetX = poses.beat01A.posX;
        }

        lerpPose(poses.hero, poses.beat01A, t, 0);
        lollipopTarget.posX = targetX;
        lollipopTarget.posY += crossLiftY * arcK;
        lollipopTarget.scale =
          lollipopTarget.scale + (crossScale - lollipopTarget.scale) * arcK;
        lollipopTarget.rotZ += crossBankZ * bankK;
      }
    };

    // Arm frosted veil + dark initial phase for desktop wipe
    rules.dataset.wipeArmed = 'true';
    rules.dataset.wipeDone = 'false';
    if (rulesMist) rulesMist.dataset.wipePhase = 'dark';
    applyGlobalTheme('dark', 'dark', 'studio');
    rules.style.setProperty('--wipe-x', '0%');
    rules.style.setProperty('--wipe-mist-opacity', '1');
    rules.style.setProperty('--wipe-shimmer-opacity', '0');
    syncPinSpacerHeight();

    // ScrollTrigger tracks the exact 118vh pin window while native CSS position: sticky
    // handles zero-jitter pinning with zero dead void.
    wipePinTrigger = ScrollTrigger.create({
      trigger: rulesPinWrap,
      start: 'top top',
      end: () => `+=${Math.round(Math.max(1, window.innerHeight) * WIPE_PIN_VH)}`,
      scrub: true,
      invalidateOnRefresh: true,
      onEnter: (self) => {
        setLollipopLayer(true);
        wipeNavState.pinActive = true;
        wipeNavState.wipeProgress = self.progress;
        const wipeTheme = applyRulesVeil(self.progress, false);
        const nextTheme: SiteTheme =
          wipeTheme === 'light' && !evaluateContactDark() ? 'light' : 'dark';
        applyGlobalTheme(nextTheme, nextTheme, 'wipe');
        applyWipePose(self.progress);
      },
      onEnterBack: (self) => {
        setLollipopLayer(true);
        wipeNavState.pinActive = true;
        wipeNavState.wipeProgress = self.progress;
        const wipeTheme = applyRulesVeil(self.progress, false);
        const nextTheme: SiteTheme =
          wipeTheme === 'light' && !evaluateContactDark() ? 'light' : 'dark';
        applyGlobalTheme(nextTheme, nextTheme, 'wipe');
        applyWipePose(self.progress);
      },
      onUpdate: (self) => {
        if (self.isActive) {
          setLollipopLayer(true);
          wipeNavState.pinActive = true;
          wipeNavState.wipeProgress = self.progress;
          const wipeTheme = applyRulesVeil(self.progress, false);
          const nextTheme: SiteTheme =
            wipeTheme === 'light' && !evaluateContactDark() ? 'light' : 'dark';
          applyGlobalTheme(nextTheme, nextTheme, 'wipe');
          applyWipePose(self.progress);
        }
      },
      onLeave: () => {
        applyRulesVeil(1, false);
        wipeNavState.pinActive = false;
        wipeNavState.wipeProgress = 1;
        const nextTheme: SiteTheme = evaluateContactDark() ? 'dark' : 'light';
        applyGlobalTheme(nextTheme, nextTheme, 'studio');
      },
      onLeaveBack: () => {
        applyRulesVeil(0, true);
        wipeNavState.pinActive = false;
        wipeNavState.wipeProgress = 0;
        isContactDark = false;
        applyGlobalTheme('dark', 'dark', 'studio');
      },
    });

    measureAnchors();

    // Immediately jump to the exact post-wipe Paper Light position for `#rules` anchor visits
    let rulesHashLocked = false;
    const syncToRulesEnd = (instant = true) => {
      measureAnchors();
      const targetY = anchors.wipeEnd;
      if (instant) {
        document.documentElement.dataset.themeInstant = 'true';
      }
      const lenis = getLenis();
      if (lenis && instant) {
        lenis.scrollTo(targetY, { immediate: true });
      } else {
        window.scrollTo({
          top: targetY,
          behavior: instant ? 'instant' : 'auto',
        });
      }
      isContactDark = false;
      evaluate(targetY);
      snapLollipopToTarget();
      applyRulesVeil(1, false);
      applyGlobalTheme('light', 'light', 'studio');
      setLollipopLayer(false);
      setLollipopRenderInRange(false);
      if (ruleRows.length) {
        ruleRows.forEach((r, idx) => {
          r.dataset.active = idx === 0 ? 'true' : 'false';
        });
      }
      if (rulesCurrent) rulesCurrent.textContent = '01';
      if (rulesProgressFill) gsap.set(rulesProgressFill, { scaleX: 0 });
      if (instant) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            delete document.documentElement.dataset.themeInstant;
          });
        });
      }
    };

    const onAnchorResolve = (hashId: string): number | null => {
      if (hashId !== 'rules') return null;
      rulesHashLocked = false;
      measureAnchors();
      // Sync visual wipe + light theme immediately on click so there is zero black flash
      window.requestAnimationFrame(() => {
        syncToRulesEnd(true);
      });
      return anchors.wipeEnd;
    };
    setAnchorResolver(onAnchorResolve);

    const onHashChange = () => {
      if (window.location.hash === '#rules') {
        rulesHashLocked = false;
        syncToRulesEnd(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);

    masterTrigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      invalidateOnRefresh: true,
      onUpdate: (self) => evaluate(self.scroll()),
    });

    const isInitialRulesHash = window.location.hash === '#rules';
    if (isInitialRulesHash) {
      rulesHashLocked = true;
      const releaseRulesLock = () => {
        rulesHashLocked = false;
      };
      window.addEventListener('wheel', releaseRulesLock, { once: true, passive: true });
      window.addEventListener('touchstart', releaseRulesLock, { once: true, passive: true });
      window.addEventListener('keydown', releaseRulesLock, { once: true });
      syncToRulesEnd(true);
    } else {
      evaluate(window.scrollY);
      snapLollipopToTarget();
    }

    const onRefresh = () => {
      measureAnchors();
      if (rulesHashLocked && window.location.hash === '#rules') {
        syncToRulesEnd(true);
        return;
      }
      evaluate(masterTrigger?.scroll() ?? window.scrollY);
      snapLollipopToTarget();
    };
    ScrollTrigger.addEventListener('refresh', onRefresh);

    const onWindowLoad = () => {
      if (rulesHashLocked && window.location.hash === '#rules') {
        syncToRulesEnd(true);
      }
    };
    window.addEventListener('load', onWindowLoad, { once: true });

    return () => {
      setAnchorResolver(null);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('load', onWindowLoad);
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      masterTrigger?.kill();
      wipePinTrigger?.kill();
      setLollipopRenderInRange(true);
      wipeNavState.pinActive = false;
      wipeNavState.wipeProgress = 0;
      wipeNavState.theme = 'dark';
      notifyWipeNav();
      document.documentElement.dataset.siteTheme = 'dark';
      document.documentElement.dataset.themeTransition = 'studio';
      setLollipopLayer(false);
      rulesPinWrap.style.paddingTop = '';
      rulesPinWrap.style.paddingBottom = '';
      rulesPinWrap.style.minHeight = '';
      rules.dataset.wipeArmed = 'false';
      rules.dataset.wipeDone = 'false';
      rules.dataset.rulesTheme = 'light';
      if (contact) contact.dataset.contactTheme = 'light';
      if (footer) footer.dataset.footerTheme = 'light';
      if (rulesMist) rulesMist.dataset.wipePhase = 'dark';
      rules.style.removeProperty('--wipe-x');
      rules.style.removeProperty('--wipe-mist-opacity');
      rules.style.removeProperty('--wipe-shimmer-opacity');
    };
  });

  // Mobile (< 768px): native momentum scroll, NO pin, NO frosted veil, direct Paper Light #rules -> dark footer flip
  mm.add('(max-width: 767px)', () => {
    setLollipopLayer(false);
    setLollipopRenderInRange(false);
    if (rules) {
      rules.dataset.wipeArmed = 'false';
      rules.dataset.wipeDone = 'false';
      rules.dataset.rulesTheme = 'light';
      rules.style.removeProperty('--wipe-x');
      rules.style.removeProperty('--wipe-mist-opacity');
      rules.style.removeProperty('--wipe-shimmer-opacity');
    }
    const detachContactFlip = attachStaticContactFlipSync();

    // Ensure direct /#rules navigation on mobile lands cleanly on Paper Light #rules
    const onMobileRulesHash = () => {
      if (window.location.hash === '#rules' && rules) {
        isContactDark = false;
        applyGlobalTheme('light', 'light', 'studio');
        const top = rules.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.max(0, top - 72), behavior: 'instant' });
      }
    };
    if (window.location.hash === '#rules') {
      window.requestAnimationFrame(() => {
        onMobileRulesHash();
        delete document.documentElement.dataset.themeInstant;
      });
    } else {
      delete document.documentElement.dataset.themeInstant;
    }
    window.addEventListener('hashchange', onMobileRulesHash);

    return () => {
      window.removeEventListener('hashchange', onMobileRulesHash);
      detachContactFlip();
      setLollipopRenderInRange(true);
    };
  });

  // ---------------------------------------------------------------------------
  // Beat 03: Sticky Rules — Slim Horizontal Progress Bar, Counter & DrawSVG
  // Measured live via getBoundingClientRect() so sticky pinning never skews it.
  // ---------------------------------------------------------------------------
  if (rulesList && rulesProgressFill) {
    gsap.set(rulesProgressFill, {
      scaleX: 0,
      transformOrigin: 'left center',
    });
  }

  if (ruleRows.length) {
    const setActiveRow = (activeIdx: number) => {
      ruleRows.forEach((r, idx) => {
        r.dataset.active = idx === activeIdx ? 'true' : 'false';
      });
      const num = ruleRows[activeIdx]?.dataset.ruleNumber ?? '01';
      if (rulesCurrent && rulesCurrent.textContent !== num) {
        rulesCurrent.textContent = num;
      }
    };

    const syncRulesCounter = () => {
      const vh = Math.max(1, window.innerHeight);
      const probeY = vh * 0.42;

      if (rules && rules.dataset.wipeArmed === 'true' && rules.dataset.wipeDone !== 'true') {
        setActiveRow(0);
        if (rulesProgressFill) {
          gsap.set(rulesProgressFill, { scaleX: 0 });
        }
        return;
      }

      if (rulesList && rulesProgressFill) {
        const listRect = rulesList.getBoundingClientRect();
        const startTop = rules ? parseFloat(getComputedStyle(rules).paddingTop) || 96 : 96;
        const scrolledPastUnlock = startTop - listRect.top;
        const travel = Math.max(1, listRect.height - Math.max(200, vh * 0.48));
        const progress = clamp01(scrolledPastUnlock / travel);
        gsap.set(rulesProgressFill, { scaleX: progress });
      }

      let activeIdx = 0;
      ruleRows.forEach((row, index) => {
        const rect = row.getBoundingClientRect();
        if (rect.top <= probeY) {
          activeIdx = index;
        }
      });
      setActiveRow(activeIdx);
    };

    syncRulesCounter();
    const lenis = getLenis();
    const onRulesScroll = () => syncRulesCounter();
    lenis?.on('scroll', onRulesScroll);
    window.addEventListener('scroll', onRulesScroll, { passive: true });
    window.addEventListener('resize', onRulesScroll, { passive: true });
    cleanups.push(() => {
      lenis?.off('scroll', onRulesScroll);
      window.removeEventListener('scroll', onRulesScroll);
      window.removeEventListener('resize', onRulesScroll);
    });

    ruleRows.forEach((row) => {
      const iconPaths = Array.from(
        row.querySelectorAll<SVGPathElement>('[data-rule-icon]'),
      ).sort(
        (a, b) =>
          Number(a.dataset.drawOrder ?? 0) - Number(b.dataset.drawOrder ?? 0),
      );
      const divider = row.querySelector<SVGLineElement>('[data-rule-divider]');

      if (iconPaths.length || divider) {
        if (iconPaths.length) gsap.set(iconPaths, { drawSVG: '0% 0%' });
        if (divider) gsap.set(divider, { drawSVG: '0% 0%' });

        const drawTrigger = ScrollTrigger.create({
          trigger: row,
          start: 'top 84%',
          once: true,
          onEnter: () => {
            if (iconPaths.length) {
              gsap.to(iconPaths, {
                drawSVG: '0% 100%',
                duration: 0.65,
                stagger: 0.08,
                ease: 'power2.out',
              });
            }
            if (divider) {
              gsap.to(divider, {
                drawSVG: '0% 100%',
                duration: 0.75,
                ease: 'power2.out',
              });
            }
          },
        });
        cleanups.push(() => drawTrigger.kill());
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Beat 04: Footer Monumental Wordmark Fill Scrub + Hover Completion
  // ---------------------------------------------------------------------------
  if (footer && wordmarkRect) {
    const wordmarkTween = gsap.fromTo(
      wordmarkRect,
      { attr: { width: 0 } },
      {
        attr: { width: 1200 },
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top 92%',
          end: 'top 42%',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      },
    );
    cleanups.push(() => wordmarkTween.kill());

    if (wordmark) {
      const onWordmarkEnter = () => {
        gsap.to(wordmarkRect, {
          attr: { width: 1200 },
          duration: 0.45,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      };
      wordmark.addEventListener('pointerenter', onWordmarkEnter);
      cleanups.push(() => wordmark.removeEventListener('pointerenter', onWordmarkEnter));
    }
  }

  ScrollTrigger.refresh();

  return () => {
    for (const fn of cleanups) fn();
    mm.revert();
    setLollipopLayer(false);
    resetLollipopState();
  };
}
