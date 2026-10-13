const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const active = new Set<Animation>();

// Base styles remain visible. If enhancement fails, nothing awaits a reveal.
export function reveal(element: Element, delay = 0, distance = 24): void {
  if (reduce.matches || typeof element.animate !== "function") return;
  const animation = element.animate(
    [{ opacity: 0.35, transform: `translateY(${distance}px)` }, { opacity: 1, transform: "none" }],
    { duration: 640, delay, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
  );
  active.add(animation);
  const done = () => active.delete(animation);
  animation.addEventListener("finish", done, { once: true });
  animation.addEventListener("cancel", done, { once: true });
}

export function cancelReveals(): void {
  active.forEach(animation => animation.cancel());
  active.clear();
}
reduce.addEventListener("change", () => { if (reduce.matches) cancelReveals(); });

export function revealCollection(): void {
  const tile = document.querySelector(".collection-tile");
  if (!tile || typeof IntersectionObserver !== "function") return;
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      reveal(tile, 0, 28);
      observer.disconnect();
    }
  }, { threshold: 0.2 });
  observer.observe(tile);
  window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
}
