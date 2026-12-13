import React, { useEffect, useRef, useState } from "react";

const CELLS = 19;
const cities = ["CAEN", "BORDEAUX", "TOULOUSE", "BUENOS AIRES", "TOULOUSE"];
const ready = "READY FOR DEPARTURE";
const next = "NEXT CHAPTER AHEAD";
const center = (message: string) =>
  message.padStart(Math.floor((CELLS + message.length) / 2)).padEnd(CELLS);

// Four turns of a split flap. The two fixed halves and the two moving
// leaves read adjacent letters from the same strip at the hinge.
const turnMs = 164;
const staggerMs = 8;
const turns = 4;
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function makeStrip(from: string, to: string, index: number) {
  const start = from === " " ? index * 5 : alphabet.indexOf(from) + 1;
  let strip = from;
  for (let n = start; strip.length < turns; n++) {
    const letter = alphabet[n % alphabet.length];
    if (letter !== to) strip += letter;
  }
  return strip + to;
}

function Flap({ strip }: { strip: string }) {
  const oldFace = Array.from(strip).join("\n");
  const newFace = Array.from(strip.slice(1) + strip[turns]).join("\n");
  return (
    <>
      <i><b>{newFace}</b></i>
      <i className="pr-lower"><b>{oldFace}</b></i>
      <i className="pr-fold"><b>{oldFace}</b></i>
      <i className="pr-unfold pr-lower"><b>{newFace}</b></i>
    </>
  );
}

export function PrecisionDepartureBoard({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [boardState, setBoardState] = useState({
    message: cities[0], started: 0, strips: [] as string[],
  });
  const { message, strips } = boardState;
  const manual = useRef(false);
  const target = center(message);

  useEffect(() => {
    const board = ref.current;
    if (!board || !("IntersectionObserver" in window)) return;
    let city = 0;
    let timer = 0;
    let visible = false;
    let threshold = 0;
    let lastMessage = "";

    const setMessage = (message: string) => {
      const now = performance.now();
      setBoardState((last) => {
        if (last.message === message) return last;
        const previous = center(last.message);
        // If scrolling interrupts a turn, pick up at the visible face of
        // each cell instead of jumping to the interrupted destination.
        const strips = Array.from(center(message), (letter, i) => {
          const elapsed = now - last.started - i * staggerMs;
          const face = Math.min(turns, Math.max(0, Math.round(elapsed / turnMs)));
          return makeStrip(last.strips[i]?.[face] ?? previous[i], letter, i);
        });
        return { message, strips, started: now };
      });
    };
    const measure = () => {
      const top = board.getBoundingClientRect().top + window.scrollY;
      threshold = Math.max(100, top - window.innerHeight * 0.52);
    };
    const sync = () => {
      window.clearTimeout(timer);
      if (
        !visible ||
        document.hidden ||
        manual.current ||
        city === cities.length - 1
      )
        return;
      timer = window.setTimeout(
        () => {
          city += 1;
          setMessage(cities[city]);
          sync();
        },
        city === 0 ? 1550 : 2120,
      );
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (!manual.current) {
        if (y < 6) return;
        manual.current = true;
        window.clearTimeout(timer);
      }
      // A small dead band prevents oscillation around the changeover.
      const cutoff = lastMessage === next ? threshold - 24 : threshold;
      const target = y > cutoff ? next : ready;
      if (lastMessage !== target) {
        lastMessage = target;
        setMessage(target);
      }
    };
    measure();
    onScroll();
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        sync();
      },
      { threshold: 0.5 },
    );
    observer.observe(board);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (!strips.length) return;
    const finish = () => setBoardState((state) =>
      state.strips === strips ? { ...state, strips: [] } : state,
    );
    if (reduced) return finish();
    const duration = turns * turnMs + (CELLS - 1) * staggerMs;
    const timer = window.setTimeout(finish, duration + 32);
    return () => window.clearTimeout(timer);
  }, [strips, reduced]);

  return (
    <div
      ref={ref}
      className="pr-board"
      role="img"
      aria-label={message}
      style={{ "--turn": turnMs + "ms", "--turns": turns } as React.CSSProperties}
    >
      {Array.from(target, (letter, i) => (
        <span
          key={message + i}
          aria-hidden="true"
          style={{ "--delay": i * staggerMs + "ms" } as React.CSSProperties}
        >
          {!reduced && strips[i] ? <Flap strip={strips[i]} /> : letter}
        </span>
      ))}
    </div>
  );
}
