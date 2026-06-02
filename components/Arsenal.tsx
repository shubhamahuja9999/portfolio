"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import { TECH } from "@/lib/techLogos";

type Tech = { tech: string; label: string; size: string };
type Row = { cue: string; items: Tech[] };

// Grouped by action verb → technologies that logically belong to each (resume-accurate).
// Sizes stay varied for the typographic-poster feel.
const ROWS: Row[] = [
  { cue: "i speak", items: [
    { tech: "python", label: "Python", size: "s-xl" },
    { tech: "javascript", label: "JavaScript", size: "s-lg" },
    { tech: "cpp", label: "C++", size: "s-xl" },
  ] },
  { cue: "build with", items: [
    { tech: "next", label: "Next.js", size: "s-lg" },
    { tech: "node", label: "Node.js", size: "s-md" },
    { tech: "crewai", label: "CrewAI", size: "s-xl" },
  ] },
  { cue: "automate using", items: [
    { tech: "n8n", label: "n8n", size: "s-md" },
    { tech: "rest", label: "REST\u00A0APIs", size: "s-lg" },
    { tech: "pandas", label: "Pandas", size: "s-xl" },
  ] },
  { cue: "& wield", items: [
    { tech: "aiagents", label: "AI\u00A0Agents", size: "s-md" },
    { tech: "googleads", label: "Google\u00A0Ads", size: "s-lg" },
    { tech: "git", label: "Git", size: "s-xl" },
  ] },
];

// flat, render-order list → stable global index for hover state + squiggle pick
const WORDS: Tech[] = ROWS.flatMap((r) => r.items);

// hand-drawn curvy underlines (stretched to each word's width)
const SQUIGGLES = [
  "M4 14 C 36 3, 60 23, 92 12 S 150 3, 196 13",
  "M4 12 q 32 -13 64 0 t 64 0 t 60 0",
  "M4 16 C 40 5, 72 6, 104 14 S 168 23, 196 9",
  "M4 11 C 30 20, 64 2, 100 12 S 166 20, 196 11",
];

function TechLogo({ k }: { k: string }) {
  const t = TECH[k];
  if (!t) return null;
  if (t.raw)
    return <svg viewBox={t.vb} xmlns="http://www.w3.org/2000/svg" dangerouslySetInnerHTML={{ __html: t.raw }} />;
  return (
    <svg viewBox={t.vb} xmlns="http://www.w3.org/2000/svg">
      <path d={t.d} fill={t.color} />
    </svg>
  );
}

function SkillWord({
  item,
  idx,
  active,
  onEnter,
  onLeave,
}: {
  item: Tech;
  idx: number;
  active: boolean;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const d = SQUIGGLES[idx % SQUIGGLES.length];
  return (
    <span
      className={`skill ${item.size}${active ? " on" : ""}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {item.label}
      {/* underline is hidden by default (CSS opacity 0) and only draws on hover */}
      <svg className="ul" viewBox="0 0 200 24" preserveAspectRatio="none">
        <motion.path
          d={d}
          initial={false}
          animate={{ pathLength: active ? 1 : 0 }}
          transition={{ duration: 0.45, ease: [0.7, 0, 0.3, 1] }}
        />
      </svg>
    </span>
  );
}

export default function Arsenal() {
  // single source of truth for which word is hovered (index, or null)
  const [active, setActive] = useState<number | null>(null);
  const activeTech = active != null ? WORDS[active].tech ?? null : null;

  // logo trails the pointer with a spring lag (acts as a custom cursor)
  const mx = useMotionValue(-200);
  const my = useMotionValue(-200);
  const x = useSpring(mx, { stiffness: 350, damping: 28, mass: 0.5 });
  const y = useSpring(my, { stiffness: 350, damping: 28, mass: 0.5 });

  // BUG FIX: on fast scroll, onMouseLeave may never fire — so clear on scroll.
  useEffect(() => {
    const clear = () => setActive(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => window.removeEventListener("scroll", clear);
  }, []);

  // hide the global dot cursor whenever a logo is showing
  useEffect(() => {
    document.body.classList.toggle("hide-dot", activeTech != null);
    return () => document.body.classList.remove("hide-dot");
  }, [activeTech]);

  return (
    <section
      className="arsenal"
      onMouseMove={(e) => {
        mx.set(e.clientX - 44);
        my.set(e.clientY - 44);
      }}
      onMouseLeave={() => setActive(null)} // container-level fallback clear
    >
      <span className="chapter">
        <span className="idx">[ 02 ]</span>
        <span className="sys">ARSENAL.SYS</span>
      </span>

      {/* each verb starts its own row; cursive cue is always the left anchor,
          baseline-aligned with the uppercase tech words beside it */}
      <div className="flow flex flex-col gap-6 md:gap-8">
        {ROWS.map((row, ri) => (
          <div
            key={ri}
            className="flex flex-col md:flex-row flex-wrap items-baseline gap-x-6 gap-y-3"
          >
            <span className="cue">{row.cue}</span>
            {row.items.map((it) => {
              const gi = WORDS.indexOf(it);
              return (
                <SkillWord
                  key={gi}
                  item={it}
                  idx={gi}
                  active={active === gi}
                  onEnter={() => setActive(gi)}
                  onLeave={() => setActive(null)}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* logo-cursor: AnimatePresence guarantees the exit animation runs and the
          node unmounts, so no ghost logo is ever left stuck on screen */}
      <motion.div className="logo-cursor" style={{ x, y }}>
        <AnimatePresence>
          {activeTech && (
            <motion.div
              key={activeTech}
              style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
            >
              <span className="ring" />
              <span className="logo-svg">
                <TechLogo k={activeTech} />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
