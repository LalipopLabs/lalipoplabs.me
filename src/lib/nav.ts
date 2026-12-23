import { getLenis, lockScroll, unlockScroll } from './lenis';
import { subscribeWipeNav, wipeNavState } from './lollipopState';
import { isFinePointer } from './motion';

export function initNav(): () => void {
  const header = document.querySelector<HTMLElement>('[data-nav-header]');
  const dropdown = document.querySelector<HTMLElement>('[data-nav-dropdown]');
  const trigger = document.querySelector<HTMLButtonElement>('[data-nav-dropdown-trigger]');
  const menu = document.querySelector<HTMLElement>('[data-nav-dropdown-menu]');

  const mobileToggle = document.querySelector<HTMLButtonElement>('[data-nav-mobile-toggle]');
  const drawer = document.querySelector<HTMLElement>('[data-nav-drawer]');
  const drawerClose = document.querySelector<HTMLButtonElement>('[data-nav-drawer-close]');

  const cleanups: Array<() => void> = [];
  let dropdownOpen = false;
  let drawerOpen = false;

  const setHeaderHidden = (hidden: boolean) => {
    if (!header) return;
    const next = hidden ? 'true' : 'false';
    if (header.dataset.hidden !== next) {
      header.dataset.hidden = next;
    }
  };

  if (header) {
    let lastY = window.scrollY;
    let currentScrollY = window.scrollY;
    const lightBand = document.getElementById('rules');
    const NAV_PROBE_Y = 48;
    const POST_PIN_GRACE_PX = 200;

    const isInPostPinGrace = (y: number) =>
      wipeNavState.wipeEndY !== null &&
      y >= wipeNavState.wipeEndY &&
      y <= wipeNavState.wipeEndY + POST_PIN_GRACE_PX;

    const updateNavTheme = () => {
      if (!lightBand) {
        if (header.dataset.navTheme !== 'dark') {
          header.dataset.navTheme = 'dark';
        }
        return;
      }

      // During the desktop #rules wipe pin, flip cleanly right as wipeProgress crosses 0.50
      if (wipeNavState.pinActive) {
        const nextTheme = wipeNavState.wipeProgress >= 0.5 ? 'light' : 'dark';
        if (header.dataset.navTheme !== nextTheme) {
          header.dataset.navTheme = nextTheme;
        }
        setHeaderHidden(false);
        return;
      }

      // Gently reveal navbar just before the wipe pin engages
      if (wipeNavState.pinApproach) {
        if (header.dataset.navTheme !== 'dark') {
          header.dataset.navTheme = 'dark';
        }
        setHeaderHidden(false);
        return;
      }

      const rect = lightBand.getBoundingClientRect();
      const isOverLight = rect.top <= NAV_PROBE_Y && rect.bottom > NAV_PROBE_Y;
      const nextTheme = isOverLight ? 'light' : 'dark';
      if (header.dataset.navTheme !== nextTheme) {
        header.dataset.navTheme = nextTheme;
      }

      // Keep frosted light navbar calmly visible during the post-pin grace window
      if (isInPostPinGrace(currentScrollY)) {
        setHeaderHidden(false);
      }
    };

    const handleScroll = (currentY = window.scrollY) => {
      currentScrollY = currentY;
      updateNavTheme();
      if (
        currentY < 80 ||
        dropdownOpen ||
        drawerOpen ||
        wipeNavState.pinActive ||
        wipeNavState.pinApproach ||
        isInPostPinGrace(currentY)
      ) {
        setHeaderHidden(false);
        lastY = currentY;
        return;
      }
      const delta = currentY - lastY;
      if (Math.abs(delta) < 8) return;
      setHeaderHidden(delta > 0);
      lastY = currentY;
    };

    const lenis = getLenis();
    const onLenisScroll = ({ scroll }: { scroll: number }) => handleScroll(scroll);
    const onWindowScroll = () => handleScroll(window.scrollY);
    const onResize = () => updateNavTheme();
    const unsubWipeNav = subscribeWipeNav(updateNavTheme);

    lenis?.on('scroll', onLenisScroll);
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    handleScroll(window.scrollY);

    cleanups.push(() => {
      unsubWipeNav();
      lenis?.off('scroll', onLenisScroll);
      window.removeEventListener('scroll', onWindowScroll);
      window.removeEventListener('resize', onResize);
      setHeaderHidden(false);
      header.dataset.navTheme = 'dark';
    });
  }

  // -------------------------------------------------------------------------
  // Desktop Products Dropdown
  // -------------------------------------------------------------------------
  if (dropdown && trigger && menu) {
    let isOpen = false;
    let closeTimer = 0;
    let openedByHoverAt = 0;

    const getItems = () =>
      Array.from(menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));

    const clearCloseTimer = () => {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = 0;
      }
    };

    const setOpen = (next: boolean, restoreFocus = false) => {
      clearCloseTimer();
      if (isOpen === next) return;
      isOpen = next;
      dropdownOpen = next;
      if (next) setHeaderHidden(false);
      dropdown.dataset.open = next ? 'true' : 'false';
      trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
      menu.setAttribute('aria-hidden', next ? 'false' : 'true');
      if (next) {
        menu.removeAttribute('inert');
      } else {
        openedByHoverAt = 0;
        menu.setAttribute('inert', '');
        if (restoreFocus) trigger.focus();
      }
    };

    const scheduleClose = () => {
      clearCloseTimer();
      closeTimer = window.setTimeout(() => setOpen(false), 140);
    };

    const onTriggerClick = (e: MouseEvent) => {
      e.preventDefault();
      if (isOpen && Date.now() - openedByHoverAt < 350) {
        openedByHoverAt = 0;
        return;
      }
      setOpen(!isOpen);
    };

    const onTriggerKeydown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
        window.requestAnimationFrame(() => getItems()[0]?.focus());
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setOpen(false, true);
      }
    };

    const onMenuKeydown = (e: KeyboardEvent) => {
      const items = getItems();
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement as HTMLElement);

      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false, true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = idx >= 0 ? (idx + 1) % items.length : 0;
        items[nextIdx]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = idx >= 0 ? (idx - 1 + items.length) % items.length : items.length - 1;
        items[prevIdx]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    const onPointerEnter = () => {
      if (!isFinePointer()) return;
      clearCloseTimer();
      if (!isOpen) {
        openedByHoverAt = Date.now();
        setOpen(true);
      }
    };

    const onPointerLeave = () => {
      if (!isFinePointer()) return;
      scheduleClose();
    };

    const onFocusOut = (e: FocusEvent) => {
      const related = e.relatedTarget as Node | null;
      if (related && dropdown.contains(related)) return;
      if (isOpen) setOpen(false);
    };

    const onDocumentPointerDown = (e: PointerEvent) => {
      if (!isOpen) return;
      if (!dropdown.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onMenuClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href]')) {
        setOpen(false);
      }
    };

    trigger.addEventListener('click', onTriggerClick);
    trigger.addEventListener('keydown', onTriggerKeydown);
    menu.addEventListener('keydown', onMenuKeydown);
    menu.addEventListener('click', onMenuClick);
    dropdown.addEventListener('pointerenter', onPointerEnter);
    dropdown.addEventListener('pointerleave', onPointerLeave);
    dropdown.addEventListener('focusout', onFocusOut);
    document.addEventListener('pointerdown', onDocumentPointerDown);

    cleanups.push(() => {
      clearCloseTimer();
      trigger.removeEventListener('click', onTriggerClick);
      trigger.removeEventListener('keydown', onTriggerKeydown);
      menu.removeEventListener('keydown', onMenuKeydown);
      menu.removeEventListener('click', onMenuClick);
      dropdown.removeEventListener('pointerenter', onPointerEnter);
      dropdown.removeEventListener('pointerleave', onPointerLeave);
      dropdown.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('pointerdown', onDocumentPointerDown);
    });
  }

  // -------------------------------------------------------------------------
  // Mobile Slide-Down Glass Drawer (<900px)
  // -------------------------------------------------------------------------
  if (mobileToggle && drawer) {
    const getDrawerFocusables = () =>
      Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

    const setDrawerOpen = (next: boolean, restoreFocus = false) => {
      if (drawerOpen === next) return;
      drawerOpen = next;
      if (next) setHeaderHidden(false);
      drawer.dataset.open = next ? 'true' : 'false';
      drawer.setAttribute('aria-hidden', next ? 'false' : 'true');
      mobileToggle.setAttribute('aria-expanded', next ? 'true' : 'false');

      if (next) {
        drawer.removeAttribute('inert');
        lockScroll();
        window.requestAnimationFrame(() => {
          const first = getDrawerFocusables()[0];
          first?.focus();
        });
      } else {
        drawer.setAttribute('inert', '');
        unlockScroll();
        if (restoreFocus) mobileToggle.focus();
      }
    };

    const onToggleClick = () => setDrawerOpen(!drawerOpen);
    const onCloseClick = () => setDrawerOpen(false, true);

    const onDrawerClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href]')) {
        setDrawerOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!drawerOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setDrawerOpen(false, true);
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getDrawerFocusables();
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const mq = window.matchMedia('(min-width: 900px)');
    const onMqChange = (e: MediaQueryListEvent) => {
      if (e.matches && drawerOpen) {
        setDrawerOpen(false);
      }
    };

    mobileToggle.addEventListener('click', onToggleClick);
    drawerClose?.addEventListener('click', onCloseClick);
    drawer.addEventListener('click', onDrawerClick);
    document.addEventListener('keydown', onKeyDown);
    mq.addEventListener('change', onMqChange);

    cleanups.push(() => {
      if (drawerOpen) setDrawerOpen(false);
      mobileToggle.removeEventListener('click', onToggleClick);
      drawerClose?.removeEventListener('click', onCloseClick);
      drawer.removeEventListener('click', onDrawerClick);
      document.removeEventListener('keydown', onKeyDown);
      mq.removeEventListener('change', onMqChange);
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
