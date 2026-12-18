import {
  type LollipopState,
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

type LollipopPose = Omit<LollipopState, 'introScale'>;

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
  lollipopTarget.accentMix = a.accentMix + (b.accentMix - a.accentMix) * k;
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

  const tabcrate = document.getElementById('tabcrate');
  const productCard = document.querySelector<HTMLElement>('[data-product-card]');
  const whatsNext = document.querySelector<HTMLElement>('[data-whats-next]');
  const manifesto = document.getElementById('manifesto');
  const manifestoWords = document.querySelectorAll<HTMLElement>('[data-manifesto-word]');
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
    if (rulesProgressFill) {
      gsap.set(rulesProgressFill, { height: '100%', scaleY: 1, transformOrigin: 'top center' });
    }
    if (wordmarkRect) {
      wordmarkRect.setAttribute('width', '1200');
    }
    return () => {};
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
  // Lollipop Beat 00 -> 03 Deterministic Lifecycle + Beat 02 Pinned Manifesto
  // ---------------------------------------------------------------------------
  if (manifestoWords.length) {
    gsap.set(manifestoWords, { opacity: 0.18 });
  }

  const mm = gsap.matchMedia();

  const setupLollipopMatch = (poses: {
    hero: LollipopPose;
    beat01Mid: LollipopPose;
    beat01Receded: LollipopPose;
    beat02Start: LollipopPose;
    beat02End: LollipopPose;
    beat03Exit: LollipopPose;
  }) => {
    let st1: ScrollTrigger | null = null;
    let st2Arrive: ScrollTrigger | null = null;
    let st2Pin: ScrollTrigger | null = null;
    let st3Exit: ScrollTrigger | null = null;
    let manPinTween: gsap.core.Timeline | null = null;

    const evaluate = () => {
      const p3 = st3Exit?.progress ?? 0;
      const p2Pin = st2Pin?.progress ?? 0;
      const p2Arr = st2Arrive?.progress ?? 0;
      const p1 = st1?.progress ?? 0;

      if (p3 > 0) {
        // Ease in smoothly on exit toward Beat 03 Rules
        const eased = p3 * p3;
        lerpPose(poses.beat02End, poses.beat03Exit, eased);
      } else if (p2Pin > 0) {
        lerpPose(poses.beat02Start, poses.beat02End, p2Pin);
      } else if (p2Arr > 0) {
        lerpPose(poses.beat01Receded, poses.beat02Start, p2Arr);
      } else if (p1 > 0) {
        if (p1 <= 0.45) {
          lerpPose(poses.hero, poses.beat01Mid, p1 / 0.45);
        } else {
          lerpPose(poses.beat01Mid, poses.beat01Receded, (p1 - 0.45) / 0.55);
        }
      } else {
        lerpPose(poses.hero, poses.hero, 0);
      }
    };

    if (tabcrate) {
      st1 = ScrollTrigger.create({
        trigger: tabcrate,
        start: 'top bottom',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: evaluate,
      });
    }

    if (manifesto) {
      st2Arrive = ScrollTrigger.create({
        trigger: manifesto,
        start: 'top bottom',
        end: 'top top',
        invalidateOnRefresh: true,
        onUpdate: evaluate,
      });

      manPinTween = gsap.timeline({
        scrollTrigger: {
          trigger: manifesto,
          start: 'top top',
          end: '+=160%',
          pin: true,
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: evaluate,
        },
      });
      st2Pin = manPinTween.scrollTrigger ?? null;

      if (manifestoWords.length) {
        manPinTween.fromTo(
          manifestoWords,
          { opacity: 0.18 },
          {
            opacity: 1,
            stagger: 0.028,
            duration: 0.25,
            ease: 'power1.out',
          },
          0.04,
        );
      }
    }

    if (rules) {
      st3Exit = ScrollTrigger.create({
        trigger: rules,
        start: 'top bottom',
        end: 'top 52%',
        invalidateOnRefresh: true,
        onUpdate: evaluate,
      });
    }

    evaluate();
    snapLollipopToTarget();

    const onRefresh = () => {
      evaluate();
      snapLollipopToTarget();
    };
    ScrollTrigger.addEventListener('refresh', onRefresh);

    return () => {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      st1?.kill();
      st2Arrive?.kill();
      manPinTween?.kill();
      st3Exit?.kill();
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
        scale: 1,
        glassOpacity: 1,
        wireOpacity: 0.42,
        accentMix: 0,
        scanlineOpacity: 0.22,
        scanlineProgress: 0.35,
        introOpacity: 1,
      },
      beat01Mid: {
        posX: -1.85,
        posY: 0.06,
        posZ: -0.45,
        rotX: 0.12,
        rotY: Math.PI * 0.62,
        rotZ: -0.06,
        scale: 0.86,
        glassOpacity: 0.34,
        wireOpacity: 0.22,
        accentMix: 1,
        scanlineOpacity: 0.14,
        scanlineProgress: 0.42,
        introOpacity: 1,
      },
      beat01Receded: {
        posX: -1.95,
        posY: 0.12,
        posZ: -0.95,
        rotX: 0.14,
        rotY: Math.PI * 0.78,
        rotZ: -0.08,
        scale: 0.76,
        glassOpacity: 0.11,
        wireOpacity: 0.12,
        accentMix: 1,
        scanlineOpacity: 0.08,
        scanlineProgress: 0.48,
        introOpacity: 1,
      },
      beat02Start: {
        posX: -1.82,
        posY: -0.02,
        posZ: -0.1,
        rotX: 0.1,
        rotY: Math.PI * 0.96,
        rotZ: -0.04,
        scale: 0.95,
        glassOpacity: 0.75,
        wireOpacity: 0.45,
        accentMix: 1,
        scanlineOpacity: 0.28,
        scanlineProgress: 0.2,
        introOpacity: 1,
      },
      beat02End: {
        posX: -1.78,
        posY: 0.04,
        posZ: 0.05,
        rotX: 0.14,
        rotY: Math.PI * 1.92,
        rotZ: 0.05,
        scale: 0.98,
        glassOpacity: 0.03,
        wireOpacity: 1.0,
        accentMix: 1,
        scanlineOpacity: 0.9,
        scanlineProgress: 1.4,
        introOpacity: 1,
      },
      beat03Exit: {
        posX: -2.45,
        posY: 1.65,
        posZ: -0.6,
        rotX: 0.24,
        rotY: Math.PI * 2.45,
        rotZ: 0.18,
        scale: 0.72,
        glassOpacity: 0,
        wireOpacity: 0,
        accentMix: 1,
        scanlineOpacity: 0,
        scanlineProgress: 1.75,
        introOpacity: 0,
      },
    }),
  );

  // Mobile (< 900px)
  mm.add('(max-width: 899px)', () =>
    setupLollipopMatch({
      hero: {
        posX: 0,
        posY: 0.62,
        posZ: -0.3,
        rotX: 0.08,
        rotY: -0.22,
        rotZ: 0.03,
        scale: 0.54,
        glassOpacity: 1,
        wireOpacity: 0.42,
        accentMix: 0,
        scanlineOpacity: 0.22,
        scanlineProgress: 0.35,
        introOpacity: 1,
      },
      beat01Mid: {
        posX: 0,
        posY: 0.85,
        posZ: -1.1,
        rotX: 0.1,
        rotY: Math.PI * 0.45,
        rotZ: -0.04,
        scale: 0.46,
        glassOpacity: 0.2,
        wireOpacity: 0.14,
        accentMix: 1,
        scanlineOpacity: 0.1,
        scanlineProgress: 0.4,
        introOpacity: 1,
      },
      beat01Receded: {
        posX: 0,
        posY: 0.95,
        posZ: -1.45,
        rotX: 0.12,
        rotY: Math.PI * 0.65,
        rotZ: -0.06,
        scale: 0.42,
        glassOpacity: 0.09,
        wireOpacity: 0.09,
        accentMix: 1,
        scanlineOpacity: 0.06,
        scanlineProgress: 0.45,
        introOpacity: 1,
      },
      beat02Start: {
        posX: 0,
        posY: 1.15,
        posZ: -1.1,
        rotX: 0.1,
        rotY: Math.PI * 0.94,
        rotZ: -0.03,
        scale: 0.46,
        glassOpacity: 0.42,
        wireOpacity: 0.34,
        accentMix: 1,
        scanlineOpacity: 0.22,
        scanlineProgress: 0.2,
        introOpacity: 1,
      },
      beat02End: {
        posX: 0,
        posY: 1.18,
        posZ: -1.0,
        rotX: 0.14,
        rotY: Math.PI * 1.85,
        rotZ: 0.04,
        scale: 0.46,
        glassOpacity: 0.02,
        wireOpacity: 0.62,
        accentMix: 1,
        scanlineOpacity: 0.55,
        scanlineProgress: 1.4,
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
        accentMix: 1,
        scanlineOpacity: 0,
        scanlineProgress: 1.7,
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
        start: 'top 65%',
        end: 'bottom 85%',
        scrub: 0.45,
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
        start: 'top 68%',
        end: 'bottom 85%',
        scrub: 0.5,
        invalidateOnRefresh: true,
      },
    });
    cleanups.push(() => octTween.kill());
  }

  if (ruleRows.length) {
    const setActiveRow = (activeIdx: number) => {
      ruleRows.forEach((r, idx) => {
        const isActive = idx === activeIdx;
        r.dataset.active = isActive ? 'true' : 'false';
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
        start: 'top 72%',
        end: index === ruleRows.length - 1 ? 'bottom bottom' : 'bottom 72%',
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
