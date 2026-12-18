import { useCallback, useEffect, useRef, useState } from 'react';

export const MOBILE_COLLAPSED_HEADER_HEIGHT = 52;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 0.0001));
  return t * t * (3 - 2 * t);
};

export interface MobileProfileCollapseState {
  heroRef: React.RefObject<HTMLDivElement>;
  tabDockSentinelRef: React.RefObject<HTMLDivElement>;
  collapsedHeaderRef: React.RefObject<HTMLDivElement>;
  /** Continuous 0 -> 1 scroll progress from top (0) to docked tab bar (1) */
  collapseProgress: number;
  /** Smoothly eased 0 -> 1 progress for collapsed sticky header entrance */
  headerProgress: number;
  /** True once collapsed header has taken over (>= 0.65) */
  isCollapsed: boolean;
  /** True once tab switcher bar reaches its pinned sticky position below collapsed header */
  isTabPinned: boolean;
  /** Smoothly scrolls to the tab dock position if scrolled deeper inside a tab */
  scrollToTabDock: () => void;
}

export function useMobileProfileCollapse(active: boolean): MobileProfileCollapseState {
  const heroRef = useRef<HTMLDivElement>(null);
  const tabDockSentinelRef = useRef<HTMLDivElement>(null);
  const collapsedHeaderRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState({
    collapseProgress: 0,
    headerProgress: 0,
    isCollapsed: false,
    isTabPinned: false,
  });

  const rafIdRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const isTouchActiveRef = useRef(false);
  const gestureStartedAboveDockRef = useRef(false);
  const firstSwipeDockClampedRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const scrollDirRef = useRef<'down' | 'up'>('down');
  const ignoreSnapUntilRef = useRef(0);
  const tabDockYRef = useRef(0);

  const measureDockY = useCallback(() => {
    if (typeof window === 'undefined') return 0;
    const headerH =
      collapsedHeaderRef.current && collapsedHeaderRef.current.getBoundingClientRect().height > 0
        ? collapsedHeaderRef.current.getBoundingClientRect().height
        : MOBILE_COLLAPSED_HEADER_HEIGHT;

    const sentinelEl = tabDockSentinelRef.current;
    if (sentinelEl) {
      const sRect = sentinelEl.getBoundingClientRect();
      const rawDockY = window.scrollY + sRect.top - headerH;
      return Math.max(0, Math.round(rawDockY));
    }

    const heroEl = heroRef.current;
    if (heroEl) {
      const hRect = heroEl.getBoundingClientRect();
      return Math.max(0, Math.round(window.scrollY + hRect.bottom - headerH));
    }

    return 0;
  }, []);

  const syncMetrics = useCallback(() => {
    if (typeof window === 'undefined' || !active || window.innerWidth >= 1024) {
      tabDockYRef.current = 0;
      setState(prev =>
        prev.collapseProgress === 0 &&
        prev.headerProgress === 0 &&
        !prev.isCollapsed &&
        !prev.isTabPinned
          ? prev
          : {
              collapseProgress: 0,
              headerProgress: 0,
              isCollapsed: false,
              isTabPinned: false,
            }
      );
      return;
    }

    const scrollY = Math.max(0, window.scrollY);
    const dockY = measureDockY();
    tabDockYRef.current = dockY;

    const effectiveRange = Math.max(dockY, 1);
    const rawProgress = dockY > 0 ? clamp01(scrollY / effectiveRange) : 0;
    const headerProgress = dockY > 0 ? smoothstep(0.28, 0.88, rawProgress) : 0;
    const isCollapsed = headerProgress >= 0.58;
    const isTabPinned = dockY > 0 && scrollY >= dockY - 3;

    setState(prev => {
      if (
        Math.abs(prev.collapseProgress - rawProgress) < 0.004 &&
        Math.abs(prev.headerProgress - headerProgress) < 0.004 &&
        prev.isCollapsed === isCollapsed &&
        prev.isTabPinned === isTabPinned
      ) {
        return prev;
      }
      return {
        collapseProgress: rawProgress,
        headerProgress,
        isCollapsed,
        isTabPinned,
      };
    });
  }, [active, measureDockY]);

  const scheduleSnapIfSettled = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      if (!active || typeof window === 'undefined' || window.innerWidth >= 1024) return;
      if (isTouchActiveRef.current) return;
      if (Date.now() < ignoreSnapUntilRef.current) return;

      const dockY = measureDockY();
      tabDockYRef.current = dockY;
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const reachableDockY = Math.min(dockY, maxScrollY);
      if (reachableDockY < 48) {
        firstSwipeDockClampedRef.current = false;
        return;
      }

      const scrollY = Math.max(0, window.scrollY);

      // If first swipe overshot or docked at the tab bar, hold right at reachableDockY
      if (firstSwipeDockClampedRef.current && scrollY >= reachableDockY - 3) {
        if (Math.abs(scrollY - reachableDockY) > 2) {
          window.scrollTo({ top: reachableDockY, behavior: 'auto' });
        }
        return;
      }

      // Only snap while inside the Hero-to-Tab transition band
      if (scrollY <= 3 || scrollY >= reachableDockY - 3) return;

      const progress = scrollY / reachableDockY;
      const dir = scrollDirRef.current;
      let targetY = scrollY;

      if (dir === 'down') {
        targetY = progress >= 0.14 ? reachableDockY : 0;
      } else {
        targetY = progress <= 0.92 ? 0 : reachableDockY;
      }

      if (Math.abs(targetY - scrollY) <= 3) return;

      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      ignoreSnapUntilRef.current = Date.now() + 420;
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }, 85);
  }, [active, measureDockY]);

  useEffect(() => {
    if (!active) {
      gestureStartedAboveDockRef.current = false;
      firstSwipeDockClampedRef.current = false;
      setState({
        collapseProgress: 0,
        headerProgress: 0,
        isCollapsed: false,
        isTabPinned: false,
      });
      return;
    }

    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    syncMetrics();

    const handleScroll = () => {
      let currentY = Math.max(0, window.scrollY);
      const dockY = tabDockYRef.current || measureDockY();
      tabDockYRef.current = dockY;

      const rawDelta = currentY - lastScrollYRef.current;
      if (rawDelta < -1) {
        gestureStartedAboveDockRef.current = false;
        firstSwipeDockClampedRef.current = false;
      }

      // Two-step mobile swipe detent:
      // If the touch swipe began while Hero was still visible (above dockY),
      // stop cleanly at dockY so momentum does not blast past tabs on swipe #1.
      if (
        typeof window !== 'undefined' &&
        window.innerWidth < 1024 &&
        dockY >= 48 &&
        rawDelta >= -1 &&
        (gestureStartedAboveDockRef.current || firstSwipeDockClampedRef.current)
      ) {
        const maxScrollY = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const reachableDockY = Math.min(dockY, maxScrollY);
        if (currentY > reachableDockY + 2) {
          firstSwipeDockClampedRef.current = true;
          window.scrollTo({ top: reachableDockY, behavior: 'auto' });
          currentY = reachableDockY;
        }
      }

      const delta = currentY - lastScrollYRef.current;
      if (Math.abs(delta) > 1) {
        scrollDirRef.current = delta > 0 ? 'down' : 'up';
        lastScrollYRef.current = currentY;
      }

      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(() => {
          rafIdRef.current = null;
          syncMetrics();
        });
      }

      if (Date.now() >= ignoreSnapUntilRef.current && !isTouchActiveRef.current) {
        scheduleSnapIfSettled();
      }
    };

    const handleTouchStart = () => {
      isTouchActiveRef.current = true;
      const dockY = measureDockY();
      tabDockYRef.current = dockY;
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const reachableDockY = Math.min(dockY, maxScrollY);

      if (window.scrollY < reachableDockY - 6 && reachableDockY >= 48) {
        gestureStartedAboveDockRef.current = true;
        firstSwipeDockClampedRef.current = false;
      } else {
        // User is already docked at/past tab switcher: second swipe scrolls tab content freely!
        gestureStartedAboveDockRef.current = false;
        firstSwipeDockClampedRef.current = false;
      }

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };

    const handleTouchEnd = () => {
      isTouchActiveRef.current = false;
      gestureStartedAboveDockRef.current = false;
      scheduleSnapIfSettled();
    };

    const handleResize = () => {
      syncMetrics();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncMetrics());
      if (heroRef.current) ro.observe(heroRef.current);
      if (tabDockSentinelRef.current) ro.observe(tabDockSentinelRef.current);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      ro?.disconnect();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [active, measureDockY, syncMetrics, scheduleSnapIfSettled]);

  const scrollToTabDock = useCallback(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    const dockY = measureDockY();
    tabDockYRef.current = dockY;
    if (dockY <= 0) return;

    const wasAtOrPastDock = window.scrollY >= dockY - 12 || state.isCollapsed;
    if (!wasAtOrPastDock) return;

    ignoreSnapUntilRef.current = Date.now() + 480;
    firstSwipeDockClampedRef.current = false;
    gestureStartedAboveDockRef.current = false;

    if (window.scrollY > dockY + 8) {
      const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: dockY,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    } else if (Math.abs(window.scrollY - dockY) > 2) {
      window.scrollTo({ top: dockY, behavior: 'auto' });
    }

    // Re-verify dock position after React renders the switched tab content
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
        const nextDockY = measureDockY();
        if (nextDockY <= 0) return;
        const maxScrollY = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const clampedTarget = Math.min(nextDockY, maxScrollY);
        if (Math.abs(window.scrollY - clampedTarget) > 3 && window.scrollY <= nextDockY + 24) {
          window.scrollTo({ top: clampedTarget, behavior: 'auto' });
        }
        syncMetrics();
      });
    });
  }, [measureDockY, state.isCollapsed, syncMetrics]);

  return {
    heroRef,
    tabDockSentinelRef,
    collapsedHeaderRef,
    collapseProgress: state.collapseProgress,
    headerProgress: state.headerProgress,
    isCollapsed: state.isCollapsed,
    isTabPinned: state.isTabPinned,
    scrollToTabDock,
  };
}
