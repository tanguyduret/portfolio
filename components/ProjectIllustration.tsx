import React, { useEffect, useRef } from "react";
import type { precisionContent } from "../precision-content";

type Props = {
  index: number;
  copy: typeof precisionContent.fr;
  reduced: boolean;
};

export function ProjectIllustration({ index, copy, reduced }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  useEffect(() => {
    const diagram = ref.current;
    if (!diagram || reduced || played.current || !("IntersectionObserver" in window)) return;
    diagram.dataset.pending = "true";
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.45) return;
      observer.disconnect();
      played.current = true;
      delete diagram.dataset.pending;
      diagram.dataset.played = "true";
    }, { threshold: 0.45 });
    observer.observe(diagram);
    return () => {
      observer.disconnect();
      delete diagram.dataset.pending;
      delete diagram.dataset.played;
    };
  }, [reduced]);

  return (
    <div ref={ref} className={`pr-diagram pr-diagram-${index}`} aria-hidden="true">
      {index === 0 ? (
        <>
          <div className="pr-route"><i /><i /><i /></div>
          <div className="pr-diagram-labels">
            {copy.local.map((s) => <span key={s}>{s}</span>)}
          </div>
        </>
      ) : index === 1 ? (
        <div className="pr-flow">
          {copy.workflow.map((s) => <span key={s}><b>{s}</b></span>)}
        </div>
      ) : (
        <div className="pr-site-mini">
          <div className="pr-mini-brand">
            <img src="/TD-logo-light.svg" alt="" width="17" height="17" />
            {copy.title[0].replace(/\.$/, "")}
          </div>
          <div className="pr-mini-hero">
            <strong><span>{copy.title[1]}</span><em>{copy.title[2]}</em></strong>
            <svg viewBox="-54 -54 108 108" fill="none" stroke="currentColor" focusable="false">
              <g className="pr-mini-sphere">
                <g transform="rotate(-19)">
                  <circle r="39" />
                  <g opacity=".6">
                    <ellipse rx="29" ry="39" /><ellipse rx="11" ry="39" />
                    <ellipse rx="39" ry="8" />
                    <path d="M-34 -19 Q0 -8 34 -19 M-34 19 Q0 30 34 19" />
                  </g>
                </g>
                <g className="pr-mini-orbit" transform="rotate(-29)">
                  <path d="M-37 -8 C-68 -3 -46 13 0 13 S68 -3 37 -8" />
                  <circle cx="23" cy="11.6" r="2" fill="currentColor" />
                </g>
              </g>
            </svg>
          </div>
          <div className="pr-mini-grid"><i /><i /><i /></div>
        </div>
      )}
    </div>
  );
}
