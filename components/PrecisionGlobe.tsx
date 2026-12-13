import React, { useEffect, useRef } from "react";

const initialAngle = 0.85;
// A circular orbit tilted to the viewer. The sphere radius is 127 in this viewBox.
const radius = 150;
const minor = 71;
const perspective = 0.065;
const period = 32000;

function project(a: number, magnification = 1) {
  const depth = Math.sin(a);
  const cos = Math.cos(a);
  const scale = 1 / (1 - perspective * depth);
  const x = 200 + radius * cos * scale;
  const y = 192 + minor * depth * scale;
  // Analytic tangent, including the perspective term at the two turns.
  const heading = Math.atan2(minor * cos, radius * (perspective - depth));
  // Tangential speed towards the viewer foreshortens the fuselage.
  // Banking changes how much of the upper wing surface is visible.
  const approach = .79 * cos;
  const bank = .25 + .66 * depth * depth;
  const length = Math.sqrt(1 - approach * approach);
  const span = Math.cos(bank);
  const sweep = approach * Math.sin(bank);
  const size = (.462 + .085 * depth) * magnification;
  return { x, y, depth, heading, size, length, span, sweep, approach, bank };
}

type Projection = ReturnType<typeof project>;

function pose(p: Projection) {
  return `translate(${p.x} ${p.y}) rotate(${p.heading * 180 / Math.PI}) scale(${p.size})`;
}

function plan(p: Projection) {
  return `matrix(${p.length} 0 ${p.sweep} ${p.span} 0 0)`;
}

// A separate side plane keeps the fin visible as the jet banks.
// Project the swept wings independently of the circular fuselage section.
function fin(p: Projection) {
  return `matrix(${p.length} 0 ${-p.approach * p.span} ${Math.sin(p.bank)} 0 0)`;
}

function nacelle(p: Projection, side: number) {
  return `translate(${side * 9.35 * p.sweep} ${side * 9.35 * p.span}) scale(${p.length} 1)`;
}

// Project the upturned tip into each wing's own plane. The tips rise
// together in space, so they move in opposite directions in mirrored paths.
function wing(p: Projection, side: number) {
  const x = -13 - 2.6 * p.approach / (p.length * p.span);
  const y = 24.3 + side * 2.6 * Math.tan(p.bank);
  return `M7.5 1.65 0 10 -7.7 19.8 Q-9.6 22.4 ${x} ${y} Q-11.1 21.8 -10.3 19.3 L-6.7 8.3 -6.5 1.35Z`;
}

function OrbitalAircraft() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round" stroke="#f4e3bf" strokeWidth="1.05">
      <g data-plan="" transform={plan(initial)}>
        {[-1, 1].map(side => (
          <g key={side} transform={`scale(1 ${side})`}>
            <path data-wing="" fill={side < 0 ? "#766b58" : "#a9997c"} d={wing(initial, side)} />
            <path data-detail="" d="M-4.1 3.2 -4.7 8 -10.3 20.5" strokeWidth=".7" stroke="#ded0ae" fill="none"/>
            <path fill="#95866c" d="M-13 1 -21 9 -23.1 9.4 -20.6 1Z"/>
          </g>
        ))}
      </g>
      {[-1, 1].map(side => (
        <g key={side} data-engine="" transform={nacelle(initial, side)}>
          <path fill="#625b51" d="M-2 -1.15 Q2.3 -2.35 5.2 -1.65 Q6 0 5.2 1.65 Q2.3 2.35 -2 1.15Z"/>
          <path d="M4 -1.6 Q4.7 0 4 1.6" strokeWidth=".8" />
        </g>
      ))}
      <g data-hull="" transform={`scale(${initial.length} 1)`}>
        <path fill="#c6b99f" stroke="#f8efdb"
          d="M24.1 0 C23 2.4 19.7 2.55 15.6 2.55 L-8 2.55 Q-13.6 2.45 -22.5 .7 Q-24.7 0 -22.5 -.7 Q-12 -2.45 -8 -2.45 H15.6 Q22.4 -2.4 24.1 0Z"/>
        <path d="M-13 1.1 H15.7 Q19 1.15 20.3 .8" stroke="#fffae9" strokeWidth=".72" fill="none"/>
        <path d="M17.3 1.15 20.3 1.8 Q22.2 .85 22.5 -.45 L20.8 -1.3 19.65 .1 17.3 .2Z" fill="#22252a" stroke="none"/>
        <path data-detail="" d="M-10 -.5 H15" stroke="#625948" strokeDasharray=".6 2.2" strokeWidth=".72" />
      </g>
      <path data-fin="" transform={fin(initial)} fill="#746953"
        d="M-13.2 .3 -21.2 8.9 -23.9 9.1 -21.2 .35Z"/>
    </g>
  );
}

// Trace the two engine outlets through earlier positions of the aircraft.
// Both wakes share a longitudinal fade, separate from the globe's meridians.
function wakes(angle: number, magnification = 1) {
  const edges = ["", "", "", ""];
  const fade: number[] = [];
  const count = 14;
  for (let i = 0; i <= count; i++) {
    const age = i / count;
    const a = angle - .35 * age;
    const p = project(a, magnification);
    const c = Math.cos(p.heading), s = Math.sin(p.heading);
    if (!i || i === count) fade.push(p.x, p.y);
    for (let n = 0; n < 2; n++) {
      const side = n ? 1 : -1;
      const along = (-2 * p.length + side * 9.35 * p.sweep) * p.size;
      const drift = .58 * Math.sin(48 * a + side) + .27 * Math.sin(101 * a);
      const cross = side * 9.35 * p.span * p.size + age * (drift + side * .85);
      const x = p.x + c * along - s * cross;
      const y = p.y + s * along + c * cross;
      const w = (.34 + age * (.56 + .12 * Math.sin(64 * a + side))) * (1 + p.depth * .15) * magnification;
      edges[n * 2] += `${(x - s * w).toFixed(2)},${(y + c * w).toFixed(2)} `;
      edges[n * 2 + 1] = `${(x + s * w).toFixed(2)},${(y - c * w).toFixed(2)} ` + edges[n * 2 + 1];
    }
  }
  return { d: "M" + edges[0] + edges[1] + "ZM" + edges[2] + edges[3] + "Z", fade };
}

const initial = project(initialAngle);
const initialWake = wakes(initialAngle);
const stops = ["x1", "y1", "x2", "y2"];

export function PrecisionGlobe({ reduced }: { reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = host.current;
    const frame = layer.current;
    if (!box || !frame) return;
    const jet = frame.querySelector<SVGGElement>("[data-jet]")!;
    const trail = frame.querySelector<SVGPathElement>("[data-wake]")!;
    const flight = frame.querySelector<SVGGElement>("[data-flight]")!;
    const fade = frame.querySelector<SVGLinearGradientElement>("#pr-vapour")!;
    const airframe = jet.querySelector<SVGGElement>("[data-plan]")!;
    const hull = jet.querySelector<SVGGElement>("[data-hull]")!;
    const rudder = jet.querySelector<SVGPathElement>("[data-fin]")!;
    const wings = jet.querySelectorAll<SVGPathElement>("[data-wing]");
    const engines = jet.querySelectorAll<SVGGElement>("[data-engine]");
    let magnification = 1;
    const paint = (angle: number, p: Projection) => {
      jet.setAttribute("transform", pose(p));
      airframe.setAttribute("transform", plan(p));
      hull.setAttribute("transform", "scale(" + p.length + " 1)");
      rudder.setAttribute("transform", fin(p));
      engines[0].setAttribute("transform", nacelle(p, -1));
      engines[1].setAttribute("transform", nacelle(p, 1));
      wings[0].setAttribute("d", wing(p, -1));
      wings[1].setAttribute("d", wing(p, 1));
      const wake = wakes(angle, magnification);
      trail.setAttribute("d", wake.d);
      stops.forEach((name, i) => fade.setAttribute(name, String(wake.fade[i])));
    };
    let angle = initialAngle,
      raf = 0,
      last = 0,
      visible = false;
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    let behind = false;
    const sizeObserver = new ResizeObserver(([entry]) => {
      // Keep the silhouette legible on the small mobile globe.
      magnification = Math.min(1.7, Math.max(1, 165 / entry.contentRect.width));
      if (reduced) paint(initialAngle, project(initialAngle, magnification));
    });
    sizeObserver.observe(box);
    if (reduced) return () => sizeObserver.disconnect();

    function draw(now: number) {
      const dt = last ? Math.min(now - last, 50) : 0;
      last = now;
      angle += (dt * Math.PI * 2) / period;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.0001) {
        const follow = 1 - Math.exp(-dt / 145);
        x += (targetX - x) * follow;
        y += (targetY - y) * follow;
        frame!.style.transform = `translate(${x * 6}px,${y * 5}px) rotateY(${x * 7}deg) rotateX(${-y * 5}deg)`;
      }
      const point = project(angle, magnification);
      if (behind !== (point.depth < 0)) {
        behind = point.depth < 0;
        flight.setAttribute("mask", behind ? "url(#pr-far-side)" : "none");
      }
      paint(angle, point);
      flight.setAttribute("opacity", String(0.86 + 0.14 * point.depth));
      raf = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = 0;
      const active = visible && !document.hidden;
      box!.dataset.orbit = active ? "running" : "paused";
      if (active) raf = requestAnimationFrame(draw);
    }
    function move(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      const r = box!.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / r.width) * 2 - 1;
      targetY = ((e.clientY - r.top) / r.height) * 2 - 1;
    }
    function reset() {
      targetX = 0;
      targetY = 0;
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(box);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      sizeObserver.disconnect();
      cancelAnimationFrame(raf);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", sync);
      box.dataset.orbit = "paused";
      frame.style.removeProperty("transform");
      flight.removeAttribute("mask");
      flight.removeAttribute("opacity");
      magnification = 1;
      paint(initialAngle, initial);
    };
  }, [reduced]);
  return (
    <div ref={host} className="pr-globe" aria-hidden="true">
      <div ref={layer} className="pr-globe-motion">
        <div className="pr-earth">
          <div className="pr-sphere">
            {[0, 30, 60, 90, 120, 150].map((a) => (
              <i
                key={a}
                className="pr-meridian"
                style={{ transform: `rotateY(${a}deg)` }}
              />
            ))}
            {[-60, -30, 0, 30, 60].map((a) => (
              <i
                key={a}
                className="pr-parallel"
                style={{
                  transform: `translateY(${Math.sin((a * Math.PI) / 180) * 50}cqw) rotateX(90deg) scale(${Math.cos((a * Math.PI) / 180)})`,
                }}
              />
            ))}
          </div>
        </div>
        <svg viewBox="0 0 400 400" className="pr-flight" focusable="false">
          <defs>
            <linearGradient id="pr-vapour" gradientUnits="userSpaceOnUse"
              x1={initialWake.fade[0]} y1={initialWake.fade[1]} x2={initialWake.fade[2]} y2={initialWake.fade[3]}>
              <stop stopColor="#f3e7d0" stopOpacity=".84" />
              <stop offset=".42" stopColor="#d8c6a2" stopOpacity=".41" />
              <stop offset="1" stopColor="#d8c6a2" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="pr-depth">
              <stop offset="0%" stopColor="#585858" />
              <stop offset="84%" stopColor="#6a6a6a" />
              <stop offset="100%" stopColor="#fff" />
            </radialGradient>
            <mask
              id="pr-far-side"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="400"
              height="400"
            >
              <rect width="400" height="400" fill="white" />
              <circle cx="200" cy="200" r="127" fill="url(#pr-depth)" />
            </mask>
          </defs>
          <g transform="rotate(-23 200 200)" data-flight="">
            <path data-wake="" d={initialWake.d} fill="url(#pr-vapour)" />
            <g data-jet="" transform={pose(initial)}>
              <OrbitalAircraft />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
