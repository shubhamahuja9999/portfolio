"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform, useMotionValueEvent } from "framer-motion";

const ROLE = {
  title: "AI Engineer Intern",
  co: "Upthrust.io · Jun 2025 – Sep 2025",
};

// Coverage Head (extra-curricular) intentionally omitted.
const MILESTONES = [
  "Built AI agents with CrewAI to analyze ad-campaign data.",
  "Developed pipelines integrating the Google Ads API.",
  "Implemented n8n workflow automation across the stack.",
  "Integrated Claude via the Model Context Protocol (MCP) for AI-driven insights.",
];

export default function Journey() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  // progress through the timeline drives the travelling line + node activation
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "end 0.4"],
  });
  const fillHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const cometTop = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const cometOpacity = useTransform(scrollYProgress, [0, 0.02, 0.985, 1], [0, 1, 1, 0]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const n = MILESTONES.reduce(
      (acc, _, i) => (p >= (i + 0.55) / (MILESTONES.length + 0.4) ? i + 1 : acc),
      0
    );
    setActive(n);
  });

  return (
    <section className="journey wrap">
      <div className="sechead">
        <span className="chapter">
            <span className="idx">[ 04 ]</span>
            <span className="sys">JOURNEY.SYS</span>
          </span>
        <motion.h2
          initial={{ y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          The Journey
        </motion.h2>
        <span className="tag">where i&apos;ve sharpened</span>
      </div>

      <div className="timeline" ref={ref}>
        <div className="tl-spine">
          <motion.span className="tl-fill" style={{ height: fillHeight }} />
        </div>
        <motion.span className="tl-comet" style={{ top: cometTop, opacity: cometOpacity }} />

        <div className="tl-head">
          <span className="dot-wrap"><span className="dot" /></span>
          <div className="tl-text">
            <h3>{ROLE.title}</h3>
            <span className="co">{ROLE.co}</span>
          </div>
        </div>

        {MILESTONES.map((m, i) => (
          <div key={i} className={`tl-node${i < active ? " on" : ""}`}>
            <span className="dot-wrap"><span className="dot" /></span>
            <div className="tl-text">
              <span className="i">{String(i + 1).padStart(2, "0")}</span>
              <p>{m}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
