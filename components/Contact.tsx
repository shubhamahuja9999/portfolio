"use client";

import { useState, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setStatus("sent");
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send. Try again."
      );
    }
  };

  return (
    <section className="contact-section wrap">
      <div className="sechead">
        <span className="chapter">
          <span className="idx">[ 06 ]</span>
          <span className="sys">CONNECT.SYS</span>
        </span>
        <motion.h2
          initial={{ y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          Get in
          <br />
          Touch
        </motion.h2>
        <span className="tag">let&apos;s build</span>
      </div>

      <div className="contact-grid">
        {/* Left: descriptive text */}
        <motion.div
          className="contact-left"
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="contact-cta-text">
            Have a project, collaboration, or just want to talk AI?
          </p>
          <p className="contact-cta-sub">
            Drop a message and I&apos;ll get back to you within 24 hours.
          </p>
        </motion.div>

        {/* Right: form or success */}
        <motion.div
          className="contact-right"
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          <AnimatePresence mode="wait">
            {status === "sent" ? (
              <motion.div
                key="success"
                className="contact-success"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                <span className="success-icon">✓</span>
                <h3>Message received.</h3>
                <p>Systems online. I&apos;ll respond shortly.</p>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                className="contact-form"
                onSubmit={handleSubmit}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="field">
                  <input
                    type="text"
                    id="contact-name"
                    placeholder="Name"
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    required
                    disabled={status === "sending"}
                  />
                </div>
                <div className="field">
                  <input
                    type="email"
                    id="contact-email"
                    placeholder="Email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                    disabled={status === "sending"}
                  />
                </div>
                <div className="field">
                  <textarea
                    id="contact-message"
                    placeholder="Message"
                    rows={4}
                    value={form.message}
                    onChange={(e) =>
                      setForm({ ...form, message: e.target.value })
                    }
                    required
                    disabled={status === "sending"}
                  />
                </div>

                {status === "error" && (
                  <p className="contact-error">{errorMsg}</p>
                )}

                <motion.button
                  type="submit"
                  className="contact-submit"
                  disabled={status === "sending"}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                >
                  {status === "sending" ? (
                    <span className="spinner" />
                  ) : (
                    "Send Message →"
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
