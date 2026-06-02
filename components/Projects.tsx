"use client";

import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const PROJECTS = [
  {
    num: "01",
    title: "Evo Dash AI",
    body: "An AI-powered analytics dashboard for operational metrics and real-time KPIs. Automated data pipelines and CrewAI agents that cut manual analysis dramatically.",
    stack: ["CrewAI", "AI Agents", "Cloud"],
    metric: "−70%",
    label: "manual analysis",
  },
  {
    num: "02",
    title: "Warehouse AI Platform",
    body: "AI-driven warehouse analytics that monitors inventory in real time. Built ingestion pipelines and interactive dashboards to surface operational inefficiencies.",
    stack: ["Next.js", "Python"],
    metric: "Live",
    label: "inventory intel",
  },
  {
    num: "03",
    title: "Anomaly Detection Pipeline",
    body: "An anomaly detection system for operational data streams. ML inference pipelines and real-time monitoring that improved detection time significantly.",
    stack: ["GeoPandas", "TypeScript"],
    metric: "+40%",
    label: "faster detection",
  },
];

export default function Projects() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const maxX = useRef(0);

  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start start", "end end"],
  });
  // read latest maxX via ref so resize stays accurate
  const x = useTransform(scrollYProgress, (p) => -p * maxX.current);

  useEffect(() => {
    const measure = () => {
      if (!track.current) return;
      maxX.current = Math.max(0, track.current.scrollWidth - innerWidth + 48);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    // Tall section: its scroll length becomes the horizontal travel distance.
    <section className="projects" ref={section} style={{ height: "300vh", position: "relative" }}>
      <div className="proj-sticky">
        <div className="proj-inner">
          {/* Header Block */}
          <div className="proj-header">
            <div className="sechead">
              <span className="chapter">
                <span className="idx">[ 03 ]</span>
                <span className="sys">PROJECTS.SYS</span>
              </span>
              <h2>
                Selected
                <br />
                Works
              </h2>
              <span className="tag">scroll right →</span>
            </div>
          </div>

          {/* Cards Track */}
          <div className="proj-cards-wrap">
            <motion.div className="proj-track" ref={track} style={{ x }}>
              {PROJECTS.map((p) => (
                <article className="pcard" key={p.num}>
                  <div className="metric">
                    <b>{p.metric}</b>
                    <small>{p.label}</small>
                  </div>
                  <span className="pnum">{p.num}</span>
                  <div className="pcard-body">
                    <h3>{p.title}</h3>
                    <p>{p.body}</p>
                    <div className="stack">
                      {p.stack.map((s) => (
                        <span key={s}>{s}</span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
              <motion.a
                className="pcard pcard-cta"
                href="https://github.com/shubhamahuja9999"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.03 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                style={{
                  flex: "0 0 clamp(350px, 38vw, 450px)",
                  background: "transparent",
                  borderStyle: "dashed",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                <div>
                  <p
                    style={{
                      fontFamily: "var(--font-script), cursive",
                      fontSize: 46,
                      color: "var(--bone)",
                    }}
                  >
                    more in motion…
                  </p>
                  <p style={{ marginTop: 12, letterSpacing: "0.08em" }}>
                    github.com/shubhamahuja9999 →
                  </p>
                </div>
              </motion.a>
            </motion.div>
          </div>
        </div>

        {/* Hint anchored to bottom of viewport */}
        <div className="proj-hint">
          <span className="arrow">↔</span> scroll to pan · three builds
        </div>
      </div>
    </section>
  );
}
