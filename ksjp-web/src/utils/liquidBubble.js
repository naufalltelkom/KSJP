/**
 * Global delegated handler for subtle iOS Liquid Glass touch/click bubbles
 * on shape tiles (.coastal-glass-tile, .coastal-glass-subtile, .coastal-glass-dark),
 * strictly skipping Header, Footer, Nav, and form inputs.
 */
export function mountCoastalLiquidBubbles() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const prefersReduced = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onPointerDown = (event) => {
    if (prefersReduced()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    // Exclude Header, Footer, Navbar, and direct text inputs
    if (target.closest('header, nav, footer, input, select, textarea, option')) {
      return;
    }

    const tile = target.closest('.coastal-glass-tile, .coastal-glass-subtile, .coastal-glass-dark');
    if (!tile) return;

    // Ensure the matched tile itself is not inside header/nav/footer
    if (tile.closest('header, nav, footer')) return;

    const rect = tile.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));

    // Keep at most 2 active bubbles per tile so rapid taps stay crisp and clean
    const existing = tile.querySelectorAll(':scope > .ksjp-touch-bubble');
    if (existing.length >= 2) {
      existing[0].remove();
    }

    const bubble = document.createElement('span');
    bubble.setAttribute('aria-hidden', 'true');
    bubble.className = tile.classList.contains('coastal-glass-dark')
      ? 'ksjp-touch-bubble ksjp-touch-bubble--dark'
      : 'ksjp-touch-bubble';
    bubble.style.left = `${x}px`;
    bubble.style.top = `${y}px`;

    const cleanup = () => {
      if (bubble.parentNode) {
        bubble.remove();
      }
    };

    bubble.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 500);
    tile.appendChild(bubble);
  };

  document.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
  return () => {
    document.removeEventListener('pointerdown', onPointerDown, { capture: true });
  };
}
