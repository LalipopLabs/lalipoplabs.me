import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

let registered = false;

export function registerMotionPlugins(): void {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin);
  registered = true;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export interface SplitRevealOptions {
  duration?: number;
  stagger?: number;
  ease?: string;
  delay?: number;
}

export function splitReveal(
  target: gsap.DOMTarget,
  options: SplitRevealOptions = {},
): () => void {
  registerMotionPlugins();
  const {
    duration = 0.9,
    stagger = 0.08,
    ease = 'power4.out',
    delay = 0,
  } = options;

  if (prefersReducedMotion()) {
    gsap.set(target, { opacity: 1, y: 0, clearProps: 'transform' });
    return () => {};
  }

  gsap.set(target, { opacity: 1 });

  const split = SplitText.create(target, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
  });

  const tween = gsap.from(split.lines, {
    yPercent: 108,
    duration,
    stagger,
    ease,
    delay,
    clearProps: 'transform',
  });

  return () => {
    tween.kill();
    split.revert();
  };
}

export interface ScrambleOptions {
  duration?: number;
  chars?: string;
  speed?: number;
  delay?: number;
  revealDelay?: number;
}

export function scrambleOnce(
  element: HTMLElement | null,
  text?: string,
  options: ScrambleOptions = {},
): gsap.core.Tween | null {
  if (!element) return null;
  registerMotionPlugins();

  const targetText = text ?? element.dataset.scrambleText ?? element.textContent ?? '';
  if (prefersReducedMotion()) {
    element.textContent = targetText;
    element.style.opacity = '1';
    return null;
  }

  const {
    duration = 0.34,
    chars = 'upperCase',
    speed = 0.65,
    delay = 0,
    revealDelay = 0.04,
  } = options;

  element.style.opacity = '1';
  return gsap.to(element, {
    duration,
    delay,
    ease: 'none',
    scrambleText: {
      text: targetText,
      chars,
      speed,
      revealDelay,
    },
  });
}

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin };
