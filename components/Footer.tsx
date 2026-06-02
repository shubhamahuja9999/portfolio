"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

/** Official marks (simple-icons), used nominatively to link to the profiles. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" width={40} height={40} xmlns="http://www.w3.org/2000/svg">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" fill="#EFEBE2" />
    </svg>
  );
}
function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" width={40} height={40} xmlns="http://www.w3.org/2000/svg">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" fill="#4FA9FF" />
    </svg>
  );
}

type Social = {
  href: string;
  label: string;
  shape: "circle" | "squircle";
  mark: React.ReactNode;
};

const SOCIALS: Social[] = [
  { href: "https://github.com/shubhamahuja9999", label: "GitHub", shape: "circle", mark: <GitHubMark /> },
  { href: "https://linkedin.com/in/shubhamahuja99", label: "LinkedIn", shape: "squircle", mark: <LinkedInMark /> },
];

/**
 * Each social: pops in as a bouncy abstract shape (spring), then after a
 * staggered delay flips 180deg to morph into the real logo. Hover re-springs
 * the scale and forces the flip early ("as the mouse moves closer").
 */
function SocialItem({ s, index, started }: { s: Social; index: number; started: boolean }) {
  const [flipped, setFlipped] = useState(false);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setFlipped(true), 650 + index * 220);
    return () => clearTimeout(t);
  }, [started, index]);

  return (
    <motion.a
      className="social"
      href={s.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={s.label}
      initial={{ scale: 0, opacity: 0 }}
      animate={started ? { scale: hover ? 1.16 : 1, opacity: 1 } : { scale: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: hover ? 600 : 420, damping: 14, delay: started && !hover ? index * 0.16 : 0 }}
      onMouseEnter={() => { setHover(true); setFlipped(true); }}
      onMouseLeave={() => setHover(false)}
    >
      <motion.span
        className={`s-shape ${s.shape}`}
        animate={{ opacity: flipped ? 0 : 1, scale: flipped ? 0.4 : 1, rotate: flipped ? 12 : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
      />
      <motion.span
        className="s-logo"
        animate={{ opacity: flipped ? 1 : 0, scale: flipped ? 1 : 0.4, rotate: flipped ? 0 : -12 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}
      >
        {s.mark}
      </motion.span>
    </motion.a>
  );
}

export default function Footer() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.15, margin: "0px 0px -10% 0px" });

  return (
    <footer className="wrap" ref={ref}>
      <p className="foot-cta">let&apos;s build something intelligent —</p>
      <h2 className="foot-name">CONNECT</h2>

      <div className="foot-bottom">
        <div className="socials-col">
          <div className="socials">
            {SOCIALS.map((s, i) => (
              <SocialItem key={s.label} s={s} index={i} started={inView} />
            ))}
          </div>
          <p className="foot-micro">
            Professional inquiries welcome.
            <br />
            Let&apos;s build autonomous systems.
          </p>
        </div>

        <div className="foot-meta">
          <span>
            Shubham Ahuja <span className="accent">©</span> 2026 · ENGINEERED IN NEW DELHI.
          </span>
          <a href="mailto:shubhamahuja9999@gmail.com">shubhamahuja9999@gmail.com</a>
        </div>
      </div>
    </footer>
  );
}
