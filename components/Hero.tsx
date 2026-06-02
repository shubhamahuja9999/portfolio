"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";

const ModelViewer = dynamic(() => import("@/components/ModelViewer"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#0A0A0A]" /> // Sleek dark placeholder while WebGL initializes
});

const rise = {
  hidden: { opacity: 0, y: 40 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.15 + i * 0.12 },
  }),
};

export default function Hero() {
  return (
    <section className="hero relative overflow-hidden" style={{ position: "relative" }}>
      {/* Background Model Viewer Layer - z-index: 0 */}
      <div className="absolute inset-0 w-full h-screen z-0">
        <ModelViewer
          url="" /* Empty string lets it fallback to native geometric mesh */
          width="100%"
          height="100vh"
          showScreenshotButton={false}
          fadeIn={true}
          autoRotate={false} /* Handled natively inside the fallback loop */
          enableMouseParallax={true}
          enableHoverRotation={true}
          enableManualZoom={false}
          ambientIntensity={0.4}
          keyLightIntensity={1}
          environmentPreset="none"
        />
      </div>

      {/* Foreground Content - z-index: 10 with pointer-events-none to let cursor parallax work */}
      <div 
        className="hero-copy z-10 relative" 
        style={{ zIndex: 10, pointerEvents: "none" }}
      >
        <motion.p className="pretitle" variants={rise} custom={0} initial="hidden" animate="show">
          // ah, you&apos;ve <span className="scr">finally arrived</span>
        </motion.p>

        <h1>
          <span className="ln">
            <motion.span style={{ display: "block" }} variants={rise} custom={1} initial="hidden" animate="show">
              SHUBHAM
            </motion.span>
          </span>
          <span className="ln">
            <motion.span className="stroke" style={{ display: "block" }} variants={rise} custom={2} initial="hidden" animate="show">
              AHUJA
            </motion.span>
          </span>
        </h1>

        <motion.p className="subtitle" variants={rise} custom={3} initial="hidden" animate="show">
          AI Engineer <b>&amp;</b> Data Scientist
        </motion.p>
      </div>

      {/* Subtle background glow helper */}
      <div className="hero-art z-0 pointer-events-none absolute right-0 top-0 h-full w-1/2 hidden md:flex items-center justify-center">
        <span className="halo" />
      </div>

      <motion.div 
        className="scrollcue z-10" 
        style={{ zIndex: 10, pointerEvents: "none" }}
        variants={rise} 
        custom={4} 
        initial="hidden" 
        animate="show"
      >
        <span>keep scrolling</span>
        <span className="bar" />
      </motion.div>
    </section>
  );
}
