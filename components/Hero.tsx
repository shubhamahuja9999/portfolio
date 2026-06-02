"use client";

import { motion } from "framer-motion";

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
    <section className="hero">
      <div className="hero-copy">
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

      <div className="hero-art">
        <span className="halo" />
        {/* avatar lives at /public/avatar.png */}
        <motion.img
          src="/avatar.png"
          alt="Shubham Ahuja avatar"
          initial={{ opacity: 0, y: 50, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
        />
      </div>

      <motion.div className="scrollcue" variants={rise} custom={4} initial="hidden" animate="show">
        <span>keep scrolling</span>
        <span className="bar" />
      </motion.div>
    </section>
  );
}
