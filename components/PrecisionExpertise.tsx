import React, { useCallback, useEffect, useRef, useState } from "react";
import type { precisionContent } from "../precision-content";

const durations = [850, 1000, 1280, 760];
type Phase = "pending" | "ready" | "primed" | "rolling" | "static";

function Figure({ value, qualifier, index, phase, finish }: {
  value: string;
  qualifier: string;
  index: number;
  phase: Phase;
  finish: (index: number) => void;
}) {
  const duration = durations[index];
  useEffect(() => {
    if (phase !== "rolling") return;
    // A background tab or a cancelled transition may not emit transitionend.
    const fallback = window.setTimeout(() => finish(index), duration + 100);
    return () => window.clearTimeout(fallback);
  }, [phase, index, duration, finish]);

  return (
    <strong className="pr-figure" data-phase={phase}>
      {qualifier && <span className="sr-only">{qualifier} </span>}
      <data className="pr-total" value={value.replace(/\D/g, "")}>{value}</data>
      {/* Only the final value belongs in the text, even for readers that ignore aria-hidden. */}
      {phase !== "static" && (
        <span className="pr-reels" aria-hidden="true">
          {phase === "pending" ? <span data-glyph="0" /> : Array.from(value, (symbol, i) => {
            if (!/[0-9]/.test(symbol))
              return <span key={i} data-glyph={symbol} />;
            const units = i === value.length - 1;
            const steps = Number(symbol) + (i > 0 ? 10 : 0);
            const delay = 24 * i;
            return (
              <span className="pr-wheel" data-digit={symbol} key={i}>
                <span
                  className="pr-strip"
                  style={{
                    "--pr-delay": delay + "ms",
                    "--pr-time": duration - delay - (value.length - 1 - i) * 55 + "ms",
                    "--pr-distance": `-${steps * 100}%`,
                  } as React.CSSProperties}
                  onTransitionEnd={units && phase === "rolling" ? e => {
                    // Ignore a queued end event from the short preparatory turn.
                    if (e.elapsedTime >= (duration - delay - 1) / 1000) finish(index);
                  } : undefined}
                >
                  {Array.from({ length: steps + 1 }, (_, step) => (
                    <span key={step} data-glyph={step % 10} />
                  ))}
                </span>
              </span>
            );
          })}
        </span>
      )}
    </strong>
  );
}

export function PrecisionExpertise({
  copy,
  reduced,
}: {
  copy: typeof precisionContent.fr;
  reduced: boolean;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [phases, setPhases] = useState<Phase[]>(() => durations.map(() => "pending"));

  const finish = useCallback((index: number) => {
    setPhases(prev => prev.map((phase, i) => i === index ? "static" : phase));
  }, []);

  useEffect(() => {
    if (!grid.current) return;
    if (reduced || !("IntersectionObserver" in window)) {
      // The parent starts in reduced mode until it reads the system setting.
      const pending = "IntersectionObserver" in window &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPhases(prev => prev.map(p => pending && p === "pending" ? p : "static"));
      return;
    }
    const figures = Array.from<Element>(grid.current.querySelectorAll(".pr-figure"));
    setPhases(prev => prev.map(p => p === "pending" ? "ready" : p));

    // The subgrid aligns each desktop pair. One observer advances the row
    // in the same frame and naturally tracks individual figures on mobile.
    const observer = new IntersectionObserver(entries => {
      const updates = new Map<number, Phase>();
      for (const entry of entries) {
        if (!entry.isIntersecting || document.hidden) continue;
        const roll = entry.intersectionRatio >= 0.6;
        updates.set(figures.indexOf(entry.target), roll ? "rolling" : "primed");
        if (roll) observer.unobserve(entry.target);
      }
      if (updates.size) setPhases(prev => prev.map((phase, i) =>
        phase === "static" || phase === "rolling" ? phase : updates.get(i) ?? phase
      ));
    }, { rootMargin: "0px 0px 18px", threshold: [0, 0.6] });

    const observe = () => {
      observer.disconnect();
      if (!document.hidden) figures.forEach(figure => {
        if (!figure.matches('[data-phase="static"], [data-phase="rolling"]'))
          observer.observe(figure);
      });
    };
    observe();
    document.addEventListener("visibilitychange", observe);
    return () => {
      document.removeEventListener("visibilitychange", observe);
      observer.disconnect();
    };
  }, [reduced]);

  return (
    <div className="pr-expertise" ref={grid}>
      {copy.groups.map(([title, value, caption, body], i) => (
        <article key={title}>
          <h3>{title}</h3>{" "}
          <Figure value={value} qualifier={copy.figureQualifiers[i]} index={i} phase={phases[i]} finish={finish} />{" "}
          <span className="pr-unit">
            {caption}
            {i === 3 && <span className="pr-levels"> · {copy.languages}</span>}
          </span>{" "}
          <p>{body}</p>
        </article>
      ))}
    </div>
  );
}
