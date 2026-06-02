"use client";

import { motion } from "framer-motion";

export default function Foundation() {
  return (
    <section className="foundation wrap">
      <div className="sechead">
        <span className="chapter">
            <span className="idx">[ 05 ]</span>
            <span className="sys">FOUNDATION.SYS</span>
          </span>
        <motion.h2
          initial={{ y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          Core
          <br />
          Foundation
        </motion.h2>
        <span className="tag">the roots</span>
      </div>

      <div className="edu">
        <div className="cell">
          <span className="n">(01)</span>
          <div>
            <h4>
              B.Tech
              <span className="branch">
                Branch — Artificial Intelligence &amp; Data Science
              </span>
            </h4>
            <p>
              Dr. Akhilesh Das Gupta Institute of Professional Studies · 2023 –
              2027
            </p>
            <span className="now">● currently pursuing</span>
          </div>
        </div>
      </div>
    </section>
  );
}
