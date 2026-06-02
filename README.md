# Shubham Ahuja — Portfolio

A dark, smooth-scrolling personal portfolio inspired by the StringTune aesthetic —
heavy display type, scroll-scrubbed text reveals, a pinned horizontal projects rail,
and a single vermilion accent over an ink-black canvas.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion
**Fonts:** Bricolage Grotesque (display) · Hanken Grotesk (body) · Italianno (cursive accent) · JetBrains Mono (labels)

## Run it

```bash
npm install
npm run dev
# open http://localhost:3000
```

`npm run build && npm run start` for production.

## Structure

```
app/
  layout.tsx      → fonts (next/font) + metadata + body font variables
  page.tsx        → composes every section in order
  globals.css     → design tokens, dark theme, all section styling
components/
  Chrome.tsx      → custom cursor, scroll progress bar, fixed top bar
  Hero.tsx        → staggered fade-in / float-up intro
  Philosophy.tsx  → scroll-scrubbed word-by-word reveal
  Arsenal.tsx     → skill cards that stagger in on scroll
  Projects.tsx    → pinned section; vertical scroll pans cards horizontally
  Journey.tsx     → expandable hover rows for experience
  Foundation.tsx  → education grid + massive footer
tailwind.config.ts → color + font tokens
```

## How the key animations work

- **Hero** — Framer Motion `variants` with a `custom` index drive a staggered
  opacity + translateY entrance on mount.
- **Philosophy** — `useScroll({ target, offset })` tracks progress through the tall
  section; `useMotionValueEvent` lights up each word as progress crosses its index.
- **Projects (horizontal)** — the section is `320vh` tall with a `sticky` inner panel.
  `useTransform(scrollYProgress, p => -p * maxX)` converts vertical scroll into the
  track's `x` translation. `maxX` is re-measured on resize.
- **Arsenal / Journey / Foundation** — `whileInView` reveals with `viewport={{ once }}`.

## Editing content

All copy lives in plain arrays/constants at the top of each component
(`PROJECTS`, `MILESTONES`, `CARDS`, `WORDS`) — change those, not the markup.

To swap the hero avatar, replace `public/avatar.png` (portrait PNG). Its edges are
feathered in CSS via a `mask-image` radial gradient so it melts into the dark hero.

## Notes

- The custom cursor is disabled on touch devices (`@media (hover:none)`).
- Want GSAP ScrollTrigger pinning instead of the Framer sticky approach? The
  standalone `shubham-portfolio-preview.html` is the GSAP version of the same site.
```
