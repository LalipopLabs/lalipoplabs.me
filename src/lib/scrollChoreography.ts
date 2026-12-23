import { getLenis } from './lenis';
import {
  type LollipopState,
  lollipopState,
  lollipopTarget,
  resetLollipopState,
  snapLollipopToTarget,
} from './lollipopState';
import {
  gsap,
  prefersReducedMotion,
  registerMotionPlugins,
  scrambleOnce,
  ScrollTrigger,
  splitReveal,
} from './motion';

type LollipopPose = Omit<LollipopState, 'introScale' | 'accentHex' | 'accentMix'>;

function lerpPose(a: LollipopPose, b: LollipopPose, t: number): void {
  const k = Math.min(1, Math.max(0, t));
  lollipopTarget.posX = a.posX + (b.posX - a.posX) * k;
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
  const productCard = document.querySelector<HTMLElement>('[data-product-card]');
  const whatsNext = document.querySelector<HTMLElement>('[data-whats-next]');
  const manifesto = document.getElementById('manifesto');
  const manifestoWords = document.querySelectorAll<HTMLElement>('[data-manifesto-word]');
  const manifestoRoseWords = Array.from(manifestoWords).filter(
    (el) => el.dataset.accent === 'rose',
  );
  const rules = document.getElementById('rules');
  const rulesList = document.querySelector<HTMLElement>('[data-rules-list]');
  const rulesCurrent = document.querySelector<HTMLElement>('[data-rules-current]');
  const rulesProgressFill = document.querySelector<HTMLElement>('[data-rules-progress-fill]');
  const rulesOctagon = document.querySelector<SVGElement>('[data-rules-octagon]');
  const ruleRows = document.querySelectorAll<HTMLElement>('[data-rule-row]');
  const footer = document.querySelector<HTMLElement>('[data-footer]');
  const wordmark = document.querySelector<HTMLElement>('[data-wordmark]');
  const wordmarkRect = document.querySelector<SVGRectElement>('[data-wordmark-rect]');

  // ---------------------------------------------------------------------------
  // Reduced-motion static final states
  // ---------------------------------------------------------------------------
  if (reduced) {
    if (manifestoWords.length) {
      gsap.set(manifestoWords, { opacity: 1 });
    }
    if (manifestoRoseWords.length) {
      gsap.set(manifestoRoseWords, { color: '#f472b6' });
    }
    if (rulesProgressFill) {
      gsap.set(rulesProgressFill, { height: '100%', scaleY: 1, transformOrigin: 'top center' });
    }
    if (wordmarkRect) {
      wordmarkRect.setAttribute('width', '1200');
    }
    return () => {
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
          start: 'top 76%',
          end: 'bottom 46%',
          scrub: 0.35,
          invalidateOnRefresh: true,
        },
      },
    );
    cleanups.push(() => manTween.kill());
  }

  // ---------------------------------------------------------------------------
  // Lollipop 4-Stage Color & Material Arc (Beat 00 -> 01A -> 01B -> 02 -> Exit)
  // ---------------------------------------------------------------------------
  const mm = gsap.matchMedia();

  const setupLollipopMatch = (poses: {
    hero: LollipopPose;
    beat01A: LollipopPose;
    beat01B: LollipopPose;
    beat02Mid: LollipopPose;
    beat02End: LollipopPose;
    beat03Exit: LollipopPose;
  }) => {
    const anchors = {
      y0: 0,
      y1A: 1,
      y1B: 2,
      y2Mid: 3,
      y2End: 4,
      y3Exit: 5,
    };

    const measureAnchors = () => {
      const vh = Math.max(1, window.innerHeight);
      const sy = window.scrollY;
      const docTop = (el: Element | null, fallback: number) =>
        el ? el.getBoundingClientRect().top + sy : fallback;
      const docBottom = (el: Element | null, fallback: number) =>
        el ? el.getBoundingClientRect().bottom + sy : fallback;

      const pcTop = docTop(productCard, vh * 1.1);
      const wnTop = docTop(whatsNext, pcTop + vh * 0.65);
      const manTop = docTop(manifesto, wnTop + vh * 0.55);
      const manBot = docBottom(manifesto, manTop + vh * 0.95);
      const rulesTop = docTop(rules, manBot);

      // Strictly monotonic document scroll milestones — smooth pacing from Beat 00 to exit
      anchors.y0 = 0;
      anchors.y1A = Math.max(anchors.y0 + 1, pcTop - vh * 0.24);
      anchors.y1B = Math.max(anchors.y1A + 1, wnTop - vh * 0.48);
      anchors.y2Mid = Math.max(anchors.y1B + 1, manTop - vh * 0.34);
      anchors.y2End = Math.max(anchors.y2Mid + 1, rulesTop - vh * 1.02);
      anchors.y3Exit = Math.max(anchors.y2End + 1, rulesTop - vh * 0.82);
    };

    let masterTrigger: ScrollTrigger | null = null;

    const evaluate = (scrollPos?: number) => {
      const y = Math.max(0, scrollPos ?? masterTrigger?.scroll() ?? window.scrollY);
      const { y0, y1A, y1B, y2Mid, y2End, y3Exit } = anchors;

      if (y >= y3Exit) {
        lerpPose(poses.beat03Exit, poses.beat03Exit, 0);
      } else if (y >= y2End) {
        const t = Math.min(1, Math.max(0, (y - y2End) / (y3Exit - y2End)));
        lerpPose(poses.beat02End, poses.beat03Exit, t * t * (3 - 2 * t));
      } else if (y >= y2Mid) {
        const t = (y - y2Mid) / (y2End - y2Mid);
        lerpPose(poses.beat02Mid, poses.beat02End, t);
      } else if (y >= y1B) {
        const t = (y - y1B) / (y2Mid - y1B);
        lerpPose(poses.beat01B, poses.beat02Mid, t);
      } else if (y >= y1A) {
        const t = (y - y1A) / (y1B - y1A);
        lerpPose(poses.beat01A, poses.beat01B, t);
      } else {
        const t = (y - y0) / (y1A - y0);
        lerpPose(poses.hero, poses.beat01A, t);
      }
    };

    measureAnchors();
    masterTrigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      invalidateOnRefresh: true,
      onUpdate: (self) => evaluate(self.scroll()),
    });

    evaluate(window.scrollY);
    snapLollipopToTarget();

    const onRefresh = () => {
      measureAnchors();
      evaluate(masterTrigger?.scroll() ?? window.scrollY);
      snapLollipopToTarget();
    };
    ScrollTrigger.addEventListener('refresh', onRefresh);

    return () => {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      masterTrigger?.kill();
    };
  };

  // Desktop (>= 900px)
  mm.add('(min-width: 900px)', () =>
    setupLollipopMatch({
      hero: {
        posX: 1.75,
        posY: -0.05,
        posZ: 0,
        rotX: 0.08,
        rotY: -0.22,
        rotZ: 0.03,
        scale: 1.0,
        glassOpacity: 1.0,
        wireOpacity: 0.4,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.2,
        scanlineProgress: 0.35,
        introOpacity: 1,
      },
      // Beat 01A (TabCrate): centered in left negative space with ample card clearance + #82B4FF ice blue
      beat01A: {
        posX: -1.86,
        posY: 0.08,
        posZ: 0.02,
        rotX: 0.1,
        rotY: Math.PI * 0.44,
        rotZ: -0.06,
        scale: 0.94,
        glassOpacity: 0.98,
        wireOpacity: 0.3,
        blueMix: 1,
        prismMix: 0,
        scanlineOpacity: 0.26,
        scanlineProgress: 0.48,
        introOpacity: 1,
      },
      // Beat 01B (In the Lab strip): stay synced with active product accent so zero hue clash hits TabCrate
      beat01B: {
        posX: -1.82,
        posY: -0.04,
        posZ: 0.02,
        rotX: 0.12,
        rotY: Math.PI * 0.84,
        rotZ: 0.04,
        scale: 0.92,
        glassOpacity: 0.95,
        wireOpacity: 0.34,
        blueMix: 1,
        prismMix: 0,
        scanlineOpacity: 0.3,
        scanlineProgress: 0.68,
        introOpacity: 1,
      },
      // Beat 02 early: strip color back to stark monochrome, start X-ray dissolve
      beat02Mid: {
        posX: -1.86,
        posY: 0.04,
        posZ: 0.02,
        rotX: 0.1,
        rotY: Math.PI * 1.18,
        rotZ: -0.02,
        scale: 0.92,
        glassOpacity: 0.45,
        wireOpacity: 0.72,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.46,
        scanlineProgress: 0.3,
        introOpacity: 1,
      },
      // Beat 02 late: pure white/silver monochrome X-ray wireframe
      beat02End: {
        posX: -1.84,
        posY: 0.02,
        posZ: 0.02,
        rotX: 0.14,
        rotY: Math.PI * 1.85,
        rotZ: 0.05,
        scale: 0.92,
        glassOpacity: 0.03,
        wireOpacity: 1.0,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.85,
        scanlineProgress: 1.3,
        introOpacity: 1,
      },
      // Beat 02 -> 03 deliberate fade-out before Paper Light (#rules) enters
      beat03Exit: {
        posX: -1.96,
        posY: 0.56,
        posZ: -0.25,
        rotX: 0.2,
        rotY: Math.PI * 2.25,
        rotZ: 0.12,
        scale: 0.82,
        glassOpacity: 0,
        wireOpacity: 0,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0,
        scanlineProgress: 1.65,
        introOpacity: 0,
      },
    }),
  );

  // Mobile (< 900px)
  mm.add('(max-width: 899px)', () =>
    setupLollipopMatch({
      hero: {
        posX: 0,
        posY: 0.96,
        posZ: -0.35,
        rotX: 0.08,
        rotY: -0.22,
        rotZ: 0.03,
        scale: 0.42,
        glassOpacity: 1,
        wireOpacity: 0.4,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.2,
        scanlineProgress: 0.35,
        introOpacity: 1,
      },
      beat01A: {
        posX: 0,
        posY: 0.96,
        posZ: -1.35,
        rotX: 0.1,
        rotY: Math.PI * 0.45,
        rotZ: -0.05,
        scale: 0.44,
        glassOpacity: 0.18,
        wireOpacity: 0.14,
        blueMix: 1,
        prismMix: 0,
        scanlineOpacity: 0.1,
        scanlineProgress: 0.45,
        introOpacity: 1,
      },
      beat01B: {
        posX: 0,
        posY: 0.88,
        posZ: -1.35,
        rotX: 0.12,
        rotY: Math.PI * 0.84,
        rotZ: 0.04,
        scale: 0.44,
        glassOpacity: 0.18,
        wireOpacity: 0.16,
        blueMix: 1,
        prismMix: 0,
        scanlineOpacity: 0.12,
        scanlineProgress: 0.65,
        introOpacity: 1,
      },
      beat02Mid: {
        posX: 0,
        posY: 1.12,
        posZ: -1.1,
        rotX: 0.1,
        rotY: Math.PI * 1.18,
        rotZ: -0.02,
        scale: 0.44,
        glassOpacity: 0.32,
        wireOpacity: 0.42,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.3,
        scanlineProgress: 0.35,
        introOpacity: 1,
      },
      beat02End: {
        posX: 0,
        posY: 1.2,
        posZ: -1.0,
        rotX: 0.14,
        rotY: Math.PI * 1.85,
        rotZ: 0.04,
        scale: 0.44,
        glassOpacity: 0.02,
        wireOpacity: 0.6,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0.52,
        scanlineProgress: 1.3,
        introOpacity: 1,
      },
      beat03Exit: {
        posX: 0,
        posY: 2.4,
        posZ: -1.6,
        rotX: 0.2,
        rotY: Math.PI * 2.35,
        rotZ: 0.12,
        scale: 0.34,
        glassOpacity: 0,
        wireOpacity: 0,
        blueMix: 0,
        prismMix: 0,
        scanlineOpacity: 0,
        scanlineProgress: 1.65,
        introOpacity: 0,
      },
    }),
  );

  // ---------------------------------------------------------------------------
  // Beat 03: Sticky Rules — Progress Rail, Octagon Dial, Counter & DrawSVG
  // ---------------------------------------------------------------------------
  if (rulesList && rulesProgressFill) {
    gsap.set(rulesProgressFill, {
      height: '100%',
      scaleY: 0,
      transformOrigin: 'top center',
    });

    const railTween = gsap.to(rulesProgressFill, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: rulesList,
        start: 'top 54%',
        end: 'bottom 54%',
        scrub: 0.35,
        invalidateOnRefresh: true,
      },
    });
    cleanups.push(() => railTween.kill());
  }

  if (rulesList && rulesOctagon) {
    const octTween = gsap.to(rulesOctagon, {
      rotation: 180,
      transformOrigin: '50% 50%',
      ease: 'none',
      scrollTrigger: {
        trigger: rulesList,
        start: 'top 54%',
        end: 'bottom 54%',
        scrub: 0.45,
        invalidateOnRefresh: true,
      },
    });
    cleanups.push(() => octTween.kill());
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

    setActiveRow(0);

    ruleRows.forEach((row, index) => {
      const activeTrigger = ScrollTrigger.create({
        trigger: row,
        start: 'top 54%',
        end: 'bottom 54%',
        onEnter: () => setActiveRow(index),
        onEnterBack: () => setActiveRow(index),
      });
      cleanups.push(() => activeTrigger.kill());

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
    resetLollipopState();
  };
}
