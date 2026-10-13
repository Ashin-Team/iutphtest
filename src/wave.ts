// A bounded wave packet: two counter-propagating phases and their superposition.
function displacement(x: number, phase: number): [number, number] {
  const u = (x - 24) / 432;
  const envelope = Math.sin(Math.PI * u) ** 0.8;
  return [
    Math.sin(u * Math.PI * 4 - phase) * 72 * envelope,
    Math.sin(u * Math.PI * 4 + phase * 0.8 + 1.1) * 54 * envelope,
  ];
}

function paths(phase: number): string[] {
  const points = ["", "", ""];
  for (let i = 0; i <= 96; i++) {
    const x = 24 + i * 4.5;
    const [a, b] = displacement(x, phase);
    [a, b, (a + b) * 0.65].forEach((y, index) => {
      points[index] += `${i ? "L" : "M"}${x.toFixed(1)},${(240 + y).toFixed(1)} `;
    });
  }
  return points;
}

const initial = paths(0);
export const waveMarkup = `<svg class="wave-scene" viewBox="0 0 480 480" preserveAspectRatio="xMidYMid slice" role="img" aria-labelledby="wave-title">
  <title id="wave-title">طرح نمادین تداخل موج‌های فیروزه‌ای و بنفش</title>
  <defs>
    <pattern id="wave-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#a8b8c9" stroke-opacity=".08" stroke-width=".6"/></pattern>
    <linearGradient id="wave-cyan"><stop stop-color="#56d8f5" stop-opacity=".15"/><stop offset=".45" stop-color="#56d8f5"/><stop offset="1" stop-color="#c5f5ff" stop-opacity=".3"/></linearGradient>
    <linearGradient id="wave-violet"><stop stop-color="#b3a9ff" stop-opacity=".35"/><stop offset=".55" stop-color="#b3a9ff"/><stop offset="1" stop-color="#b3a9ff" stop-opacity=".15"/></linearGradient>
  </defs>
  <g aria-hidden="true">
    <rect x="24" y="24" width="432" height="432" fill="url(#wave-grid)"/>
    <g fill="none" stroke="#a8b8c9" stroke-width=".7">
      <circle cx="240" cy="240" r="174" opacity=".18" stroke-dasharray="2 7"/>
      <circle cx="240" cy="240" r="120" opacity=".15"/>
      <circle cx="240" cy="240" r="66" opacity=".12"/>
      <path d="M24 240H456M240 24V456" opacity=".25"/>
      <path d="M24 48V24H48M432 24H456V48M456 432V456H432M48 456H24V432" opacity=".5"/>
    </g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path id="wave-a" data-wave-path d="${initial[0]}" stroke="url(#wave-cyan)" stroke-width="2.3"/>
      <path id="wave-b" data-wave-path d="${initial[1]}" stroke="url(#wave-violet)" stroke-width="1.8"/>
      <path data-wave-path d="${initial[2]}" stroke="#edf4ff" stroke-opacity=".32" stroke-width="1" stroke-dasharray="2 5"/>
      <use href="#wave-a" stroke="#56d8f5" stroke-width="9" opacity=".06"/>
      <use href="#wave-b" stroke="#b3a9ff" stroke-width="8" opacity=".05"/>
    </g>
    <line class="wave-tether" x1="240" x2="240" y1="240" y2="240" stroke="#cbd5ef" stroke-opacity=".3" stroke-dasharray="2 4"/>
    <circle data-wave-node="0" cx="240" cy="240" r="4" fill="#a5eeff"/>
    <circle data-wave-node="1" cx="240" cy="288.1" r="3" fill="#d4ccff"/>
    <g fill="#a8b8c9" opacity=".6" font-family="serif" font-size="12">
      <text x="36" y="58">ψ</text><text x="437" y="260">x</text>
    </g>
    <g class="wave-legend" stroke-width="1.5"><path d="M350 398H376" stroke="#56d8f5"/><path d="M350 416H376" stroke="#b3a9ff"/></g>
    <g class="wave-legend" fill="#a8b8c9" font-family="serif" font-size="12"><text x="386" y="402">ψ₁</text><text x="386" y="420">ψ₂</text></g>
  </g>
</svg>`;

export function startWave(scene: SVGSVGElement): void {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width: 700px)");
  const lines = scene.querySelectorAll<SVGPathElement>("[data-wave-path]");
  const nodes = scene.querySelectorAll<SVGCircleElement>("[data-wave-node]");
  const tether = scene.querySelector<SVGLineElement>(".wave-tether")!;
  const events = new AbortController();
  let visible = false;
  let suspended = false;
  let frame = 0;
  let last = 0;
  let phase = 0;
  let disposed = false;

  function paint(): void {
    paths(phase).forEach((d, i) => lines[i].setAttribute("d", d));
    const y = displacement(240, phase).map(value => String(240 + value));
    nodes.forEach((node, i) => node.setAttribute("cy", y[i]));
    tether.setAttribute("y1", y[0]);
    tether.setAttribute("y2", y[1]);
  }

  function tick(now: number): void {
    if (!scene.isConnected) { dispose(); return; }
    // 30 updates/s desktop, 20 on compact screens. No geometry/layout reads.
    if (!last) last = now;
    const elapsed = now - last;
    if (elapsed >= (compact.matches ? 50 : 1000 / 30)) {
      phase += Math.min(elapsed, 100) * 0.0009;
      last = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync(): void {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (disposed) return;
    const running = visible && !document.hidden && !reduce.matches && !suspended;
    scene.dataset.motion = running ? "running" : "paused";
    if (running) frame = requestAnimationFrame(tick);
  }

  const observer = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); })
    : null;
  observer?.observe(scene);
  if (!observer) visible = true;
  document.addEventListener("visibilitychange", sync, { signal: events.signal });
  reduce.addEventListener("change", sync, { signal: events.signal });
  window.addEventListener("pagehide", event => {
    if (event.persisted) { suspended = true; sync(); } else dispose();
  }, { signal: events.signal });
  window.addEventListener("pageshow", () => { suspended = false; sync(); }, { signal: events.signal });

  function dispose(): void {
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    events.abort();
    scene.dataset.motion = "disposed";
  }
  paint();
  sync();
}
