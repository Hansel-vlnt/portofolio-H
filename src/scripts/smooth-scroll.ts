import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;
let rafId: number | null = null;

// Skip Lenis continuous RAF loop on touch/mobile devices so native momentum scrolling stays smooth.
if (!prefersReducedMotion && hasFinePointer) {
  lenis = new Lenis({
    duration: 0.95,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  const raf = (time: number) => {
    lenis?.raf(time);
    rafId = requestAnimationFrame(raf);
  };

  rafId = requestAnimationFrame(raf);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && rafId === null && lenis) {
      rafId = requestAnimationFrame(raf);
    }
  });
}

// Route in-page anchor links through Lenis on desktop while preserving keyboard focus transfer.
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (event) => {
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;

    const targetEl = document.querySelector<HTMLElement>(targetId);
    if (!targetEl) return;

    event.preventDefault();
    if (lenis) {
      lenis.scrollTo(targetEl, { offset: -64 });
    } else {
      targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }

    if (!targetEl.hasAttribute('tabindex')) {
      targetEl.setAttribute('tabindex', '-1');
    }
    targetEl.focus({ preventScroll: true });
    history.pushState(null, '', targetId);
  });
});

// Fallback for browsers without native CSS scroll-driven animation timeline support.
if (!CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
  const dockHeader = document.querySelector<HTMLElement>('.aero-dock-header');
  if (dockHeader) {
    const syncHeaderShadow = () => {
      dockHeader.classList.toggle('is-condensed', window.scrollY > 36);
    };
    window.addEventListener('scroll', syncHeaderShadow, { passive: true });
    syncHeaderShadow();
  }
}
