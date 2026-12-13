import React, { useEffect, useRef } from "react";
import { Aircraft } from "./Aircraft";

// The loaded document owns the replay flag. A full reload starts a fresh flight.
let played = false;

// Constant cruise speed between a short acceleration and a gentle run-out.
function travel(t: number) {
  const start = Math.max(0, .1 - t);
  const end = Math.max(0, t - .9);
  return (t - .035 + 3.5 * start * start - .8 * end * end) / .957;
}

// Aircraft's engine exits are at (-2, ±9.35). Sample the air in screen
// coordinates so the older parts of the wake drift instead of following the jet.
function wake(x: number, side: number) {
  let top = "";
  let bottom = "";
  for (let i = 0; i <= 28; i++) {
    const age = i / 28;
    const dx = -2 - i * 8;
    const air = x + dx;
    const drift = Math.sin(air * .054 + side) + .43 * Math.sin(air * .127 - side);
    const y = side * (9.35 + age * 3) + age * (drift * 1.65 + Math.sin(age * 8));
    const spread = .48 + age * (4.8 + .85 * Math.sin(air * .16 + side));
    top += `${dx} ${(y - spread).toFixed(2)} `;
    bottom = `${dx} ${(y + spread).toFixed(2)} ` + bottom;
  }
  return "M" + top + bottom + "Z";
}

export function FlightSignature({ reduced }: { reduced: boolean }) {
  const signature = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = signature.current;
    if (!el || reduced || played || !("IntersectionObserver" in window)) return;
    const title = el.querySelector("h2")!;
    const track = el.querySelector<HTMLElement>(".pr-fly-track")!;
    const jet = track.querySelector("svg")!;
    const trails = jet.querySelectorAll<SVGPathElement>(".pr-wake");
    let frame = 0;
    let start = 0;
    let width = 0;
    let left = 0;
    let scale = 1;
    const duration = window.matchMedia("(max-width: 700px)").matches ? 3000 : 5000;

    const measure = () => {
      const rect = title.getBoundingClientRect();
      width = document.documentElement.clientWidth;
      left = rect.left;
      track.style.width = width + "px";
      track.style.left = -left + "px";
      track.style.top = rect.top - el.getBoundingClientRect().top + rect.height / 2 + "px";
      scale = jet.getBoundingClientRect().width / 254;
      title.style.setProperty("--softness", 154 * scale + "px");
    };
    const resize = new ResizeObserver(measure);
    const finish = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      delete el.dataset.flight;
      title.style.removeProperty("--edge");
      title.style.removeProperty("--softness");
    };
    const draw = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const x = travel(t) * (width + 254 * scale) - 28 * scale;
      jet.style.transform = `translate3d(${x - 226 * scale}px, -50%, 0)`;
      trails[0].setAttribute("d", wake(x / scale, -1));
      trails[1].setAttribute("d", wake(x / scale, 1));
      // The leading edge of the veil stays behind the tail at every width.
      title.style.setProperty("--edge", x - left - 28 * scale + "px");
      if (t < 1) frame = requestAnimationFrame(draw);
      else finish();
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (played) {
        if (!entry.isIntersecting) finish();
        return;
      }
      if (entry.intersectionRatio < .55) return;
      played = true;
      el.dataset.flight = "running";
      measure();
      resize.observe(title);
      resize.observe(document.documentElement);
      frame = requestAnimationFrame(draw);
    }, { threshold: [0, .55] });

    el.dataset.flight = "waiting";
    observer.observe(title);
    return finish;
  }, [reduced]);

  return (
    <div className="pr-signature" ref={signature}>
      <h2>Let’s fly <em>together.</em></h2>
      <span className="pr-fly-track" aria-hidden="true">
        <svg viewBox="-226 -30 254 60" focusable="false">
          <defs>
            <linearGradient id="pr-condensation" gradientUnits="userSpaceOnUse" x1="-2" x2="-226">
              <stop stopColor="#f3ead7" stopOpacity=".84" />
              <stop offset=".23" stopColor="#eee2c9" stopOpacity=".53" />
              <stop offset=".62" stopColor="#e1cfac" stopOpacity=".19" />
              <stop offset="1" stopColor="#d5c299" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="url(#pr-condensation)" style={{ filter: "blur(.7px)" }}>
            <path className="pr-wake" />
            <path className="pr-wake" />
          </g>
          <Aircraft />
        </svg>
      </span>
    </div>
  );
}
