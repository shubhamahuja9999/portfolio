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
    img: "/Gemini_Generated_Image_pdgs6spdgs6spdgs.png",
  },
  {
    num: "02",
    title: "Warehouse AI Platform",
    body: "AI-driven warehouse analytics that monitors inventory in real time. Built ingestion pipelines and interactive dashboards to surface operational inefficiencies.",
    stack: ["Next.js", "Python"],
    metric: "Live",
    label: "inventory intel",
    img: "/Gemini_Generated_Image_k228mgk228mgk228.png",
  },
  {
    num: "03",
    title: "Anomaly Detection Pipeline",
    body: "An anomaly detection system for operational data streams. ML inference pipelines and real-time monitoring that improved detection time significantly.",
    stack: ["GeoPandas", "TypeScript"],
    metric: "+40%",
    label: "faster detection",
    img: "/Gemini_Generated_Image_937o5f937o5f937o.png",
  },
];

const imageVariants = {
  initial: {
    opacity: 0.85,
    scale: 1,
    filter: "blur(0px) brightness(0.9)",
  },
  hover: {
    opacity: 0.12,
    scale: 1.05,
    filter: "blur(8px) brightness(0.55)",
  },
};

const contentVariants = {
  initial: {
    opacity: 0,
    y: 35,
    scale: 0.97,
  },
  hover: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 160,
      damping: 22,
    },
  },
};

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
                <motion.article
                  className="pcard h-[500px] w-[350px] md:w-[450px] shrink-0 relative overflow-hidden flex flex-col justify-between p-8"
                  key={p.num}
                  initial="initial"
                  whileHover="hover"
                  style={{
                    height: "500px",
                  }}
                >
                  {/* Background Image - absolute z-0 */}
                  <motion.div
                    variants={imageVariants}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    style={{ zIndex: 0 }}
                  >
                    <img
                      src={p.img}
                      alt={p.title}
                      className="w-full h-full object-cover"
                    />
                    {/* Sleek Gradient Overlay */}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: "linear-gradient(to bottom, rgba(10, 10, 11, 0.7) 0%, rgba(10, 10, 11, 0.25) 50%, rgba(10, 10, 11, 0.9) 100%)",
                      }}
                    />
                  </motion.div>

                  {/* Zone 1: The Header (Persistent Top) - z-index: 20 */}
                  <div className="w-full flex justify-between items-start h-12 z-20 relative pointer-events-none">
                    <h3
                      style={{
                        margin: 0,
                        fontFamily: "var(--font-display), sans-serif",
                        fontWeight: 700,
                        fontSize: "clamp(22px, 2.6vw, 32px)",
                        letterSpacing: "-0.01em",
                        color: "var(--bone)",
                        textShadow: "0 2px 10px rgba(0, 0, 0, 0.9)",
                      }}
                    >
                      {p.title}
                    </h3>
                    <span
                      className="pnum"
                      style={{
                        margin: 0,
                        fontFamily: "var(--font-display), sans-serif",
                        fontWeight: 800,
                        fontSize: "clamp(36px, 4.5vw, 54px)",
                        lineHeight: 0.8,
                        color: "transparent",
                        WebkitTextStroke: "1.2px var(--steel)",
                        textShadow: "0 2px 10px rgba(0, 0, 0, 0.7)",
                      }}
                    >
                      {p.num}
                    </span>
                  </div>

                  {/* Zone 2: The Core Content Area (The Interactive Middle) - z-index: 10 */}
                  <motion.div
                    variants={contentVariants}
                    className="flex-1 w-full flex flex-col justify-center my-4 relative z-10"
                    style={{
                      maxHeight: "300px",
                      overflow: "hidden",
                    }}
                  >
                    {/* Metric percentage display */}
                    <div className="mb-3 text-left">
                      <b
                        style={{
                          fontFamily: "var(--font-display), sans-serif",
                          fontWeight: 800,
                          fontSize: "clamp(28px, 3vw, 44px)",
                          color: "var(--accent-2)",
                          lineHeight: "1.1",
                          textShadow: "0 2px 8px rgba(0, 0, 0, 0.8)",
                        }}
                      >
                        {p.metric}
                      </b>
                      <small
                        style={{
                          fontFamily: "var(--font-mono), monospace",
                          fontSize: "10px",
                          letterSpacing: "0.2em",
                          color: "var(--bone-dim)",
                          textTransform: "uppercase",
                          display: "block",
                          marginTop: "2px",
                        }}
                      >
                        {p.label}
                      </small>
                    </div>

                    {/* Bounded Description with Line-Clamp */}
                    <p
                      className="text-sm line-clamp-3 text-neutral-400"
                      style={{
                        color: "var(--bone-dim)",
                        fontSize: "14px",
                        lineHeight: "1.5",
                        maxWidth: "42ch",
                        margin: "0 0 14px 0",
                        display: "-webkit-box",
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        textShadow: "0 2px 8px rgba(0, 0, 0, 0.9)",
                      }}
                    >
                      {p.body}
                    </p>

                    {/* Tech stack pills in normal flow */}
                    <div className="flex flex-wrap gap-2 m-0">
                      {p.stack.map((s) => (
                        <span
                          key={s}
                          style={{
                            fontFamily: "var(--font-mono), monospace",
                            fontSize: "11px",
                            letterSpacing: "0.1em",
                            color: "var(--accent)",
                            border: "1px solid rgba(255, 61, 46, 0.25)",
                            padding: "4px 10px",
                            borderRadius: "100px",
                            background: "rgba(10, 10, 11, 0.8)",
                          }}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </motion.div>

                  {/* Zone 3: The Footer (Persistent Bottom) - z-index: 20 */}
                  <div
                    className="w-full h-8 flex items-center pt-2 border-t border-transparent z-20 relative font-mono text-[10px] tracking-[0.25em] text-[var(--bone-dim)] uppercase select-none pointer-events-none"
                    style={{
                      borderTopColor: "rgba(239, 235, 226, 0.08)",
                    }}
                  >
                    <span className="text-[var(--accent)] mr-2">↔</span> scroll to pan · three builds
                  </div>
                </motion.article>
              ))}
              <motion.a
                className="pcard pcard-cta h-[500px] shrink-0"
                href="https://github.com/shubhamahuja9999"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.03 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                style={{
                  flex: "0 0 clamp(350px, 38vw, 450px)",
                  height: "500px",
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


      </div>
    </section>
  );
}
