import { isFinePointer, prefersReducedMotion } from '../motion';
import { pointerState, resetLollipopState } from '../lollipopState';

interface RootHandle {
  unmount: () => void;
}

interface RefreshWindow extends Window {
  $RefreshReg$?: () => void;
  $RefreshSig$?: () => (type: unknown) => unknown;
}

async function ensureDevReactRefreshPreamble(): Promise<void> {
  if (!import.meta.env.DEV || typeof window === 'undefined') return;
  const win = window as RefreshWindow;
  if (win.$RefreshReg$) return;

  const refreshPath = '/@react-refresh';
  const mod = (await import(/* @vite-ignore */ refreshPath)) as {
    injectIntoGlobalHook?: (target: Window) => void;
  };
  mod.injectIntoGlobalHook?.(window);
  win.$RefreshReg$ = () => {};
  win.$RefreshSig$ = () => (type) => type;
}

export function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { alpha: true, powerPreference: 'high-performance' }) ||
      canvas.getContext('webgl', { alpha: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    ext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function initLollipopMount(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (document.body.dataset.page !== 'home') return () => {};

  const mountEl = document.getElementById('lollipop-mount');
  const rootEl = document.getElementById('lollipop-root');
  if (!mountEl || !rootEl) return () => {};

  if (prefersReducedMotion() || !supportsWebGL()) {
    mountEl.dataset.webgl = 'fallback';
    return () => {};
  }

  let disposed = false;
  let root: RootHandle | null = null;
  const fine = isFinePointer();

  const onPointerMove = (event: PointerEvent) => {
    if (!fine) return;
    pointerState.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointerState.y = -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    pointerState.active = true;
  };

  const onPointerLeave = () => {
    pointerState.active = false;
    pointerState.x = 0;
    pointerState.y = 0;
  };

  if (fine) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
  }

  const teardown = () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('mouseleave', onPointerLeave);
    mountEl.dataset.webgl = 'fallback';
    if (root) {
      try {
        root.unmount();
      } catch {
        // Ignore teardown errors during page unload
      }
      root = null;
    }
    resetLollipopState();
  };

  void (async () => {
    try {
      await ensureDevReactRefreshPreamble();

      const [{ createElement }, { createRoot }, { LollipopScene }] = await Promise.all([
        import('react'),
        import('react-dom/client'),
        import('../../islands/LollipopScene'),
      ]);

      if (disposed) return;

      const reactRoot = createRoot(rootEl);
      root = reactRoot;

      reactRoot.render(
        createElement(LollipopScene, {
          onReady: () => {
            if (!disposed) {
              mountEl.dataset.webgl = 'ready';
            }
          },
          onContextLost: () => {
            teardown();
          },
        }),
      );
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[lollipop] Failed to mount 3D canvas:', err);
      }
      teardown();
    }
  })();

  window.addEventListener('pagehide', teardown, { once: true });
  return teardown;
}
