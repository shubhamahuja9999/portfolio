"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

type BlockData = { tag: string; title: string; body: ReactNode };

const BLOCKS: BlockData[] = [
  {
    tag: "about me",
    title: "The Core Identity",
    body: (
      <>
        I am an <span className="hl">AI Engineer</span> and{" "}
        <span className="hl">Data Science student</span> specializing in building{" "}
        <span className="hl">autonomous agentic systems</span> and highly optimized{" "}
        <span className="hl">data pipelines</span>. I bridge the gap between complex
        algorithmic infrastructure and practical automation.
      </>
    ),
  },
  {
    tag: "what i do · 01",
    title: "Autonomous Intelligence",
    body: (
      <>
        Architecting <span className="hl">multi-agent frameworks</span> using tools like{" "}
        <span className="hl">CrewAI</span>. I construct systems where{" "}
        <span className="hl">intelligent agents</span> communicate, orchestrate tasks,
        analyze datasets, and generate real-time automated operational insights.
      </>
    ),
  },
  {
    tag: "what i do · 02",
    title: "Workflow Automation & Scale",
    body: (
      <>
        Eliminating manual overhead. I design enterprise automation pipelines using{" "}
        <span className="hl">n8n</span> and <span className="hl">REST&nbsp;APIs</span>,
        integrating cutting-edge <span className="hl">LLMs</span> via the{" "}
        <span className="hl">Model Context Protocol (MCP)</span> to transform raw data
        streams into self-contained tracking dashboards.
      </>
    ),
  },
];

// "Active focus" scroll-spy: each block tracks its own position through the
// viewport and illuminates (opacity 0.3 → 1) as its centre crosses the centre
// of the screen, then dims back to 0.3 as it scrolls up and out. Monochrome only.
function Block({ data, mobile }: { data: BlockData; mobile: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"], // 0 = entering bottom, 1 = leaving top
  });
  const opacity = useTransform(scrollYProgress, [0.2, 0.5, 0.8], [0.3, 1, 0.3]);

  return (
    <motion.div ref={ref} className="about-block" style={{ opacity: mobile ? 1 : opacity }}>
      <span className="k">
        <i className="spy" aria-hidden="true" />
        {data.tag} — {data.title}
      </span>
      <p>{data.body}</p>
    </motion.div>
  );
}

export default function About() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <section className="about">
      <div className="about-sticky">
        {/* left pillar stays sticky + fully lit while the right column scrolls */}
        <div className="about-left">
          <span className="chapter">
            <span className="idx">[ 01 ]</span>
            <span className="sys">IDENTITY.SYS</span>
          </span>
          <h2>
            WHAT
            <br />
            I&nbsp;DO<span className="laser">.</span>
          </h2>
          <span className="cursive">and why it matters</span>
        </div>

        <div className="about-right">
          {BLOCKS.map((b, i) => (
            <Block key={i} data={b} mobile={mobile} />
          ))}
        </div>
      </div>
    </section>
  );
}
