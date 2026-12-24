# Shubham Ahuja: portfolio

A race through my work. The homepage is a 3D race against an AI I trained; `/resume` is a plain, fast page with the same facts.

**Stack:** Next.js 14, TypeScript, Three.js. The car, driver, circuit and every sound are made in code. The see-through rivals drive real laps recorded from [RaceMind AI](https://github.com/shubhamahuja9999/RaceMind-AI).

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000

The contact form needs a [Resend](https://resend.com) key. Put it in `.env.local` as `RESEND_API_KEY=...`, and in the host's environment variables. Never commit it.

## Where things are

- `app/`: page frame, page details and the contact API
- `race/`: the race itself, see [race/README.md](race/README.md)
- `public/resume.html`: the plain résumé, served at `/resume`
- `ghost-laps/`: the recorded AI laps and the scripts that made them
- `brand/`: logo, number and the original race script
