"use client";

import { useEffect, useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import AmbientBackground from "./AmbientBackground";

export default function Chrome() {
  const cursor = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const el = cursor.current;
    if (!el) return;
    let cx = innerWidth / 2,
      cy = innerHeight / 2,
      tx = cx,
      ty = cy,
      raf = 0;

    const move = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
    };
    const loop = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    const enter = () => el.classList.add("big");
    const leave = () => el.classList.remove("big");

    window.addEventListener("mousemove", move);
    document
      .querySelectorAll("a,.pcard,.skillcard,.jrow")
      .forEach((n) => {
        n.addEventListener("mouseenter", enter);
        n.addEventListener("mouseleave", leave);
      });
    loop();
    return () => {
      window.removeEventListener("mousemove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <AmbientBackground />
      <div className="grain" />
      <div className="glow a" />
      <div className="glow b" />
      <div ref={cursor} className="cursor" />
      <motion.div className="progress" style={{ scaleX, width: "100%" }} />
      <header className="topbar">
        <span className="mark">
          SHUBHAM AHUJA<span className="pulse-dot" aria-hidden="true" />
        </span>
        <span className="mid">AI ENGINEER / DATA SCIENTIST</span>
        <span>
          DELHI, IN <span className="dot">●</span>
        </span>
      </header>
    </>
  );
}
