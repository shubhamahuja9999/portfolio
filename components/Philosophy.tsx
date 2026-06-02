"use client";

import { useRef, useState } from "react";
import { useScroll, useMotionValueEvent } from "framer-motion";

const WORDS: { t: string; accent?: boolean }[] = [
  { t: "To" },
  { t: "master" },
  { t: "the" },
  { t: "data" },
  { t: "is" },
  { t: "to" },
  { t: "master" },
  { t: "the" },
  { t: "future.", accent: true },
];

export default function Philosophy() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  // Track progress across the tall section (start when it enters, end when it leaves).
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(Math.round(p * WORDS.length));
  });

  return (
    <section className="philosophy" ref={ref}>
      <span className="ph-index chapter">
        <span className="idx">[ 00 ]</span>
        <span className="sys">PHILOSOPHY.SYS</span>
      </span>
      <div className="sticky">
        <p className="quote">
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={`w${w.accent ? " accent" : ""}${i < active ? " on" : ""}`}
            >
              {w.t}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
