# Car 99: track test

A separate test page. It does not touch the portfolio site.

Run `npm install` once, then `npm run dev`, and open http://localhost:5199

- `resume.html`: the plain page, no JavaScript. Print it to A4 to remake `public/Shubham-Ahuja-Resume.pdf` after any edit
- `src/garage.js`: scenes 1 to 4, their lighting, text and cameras
- `src/driver.js`: the stand-in driver, styled after the avatar
- `src/finale.js`: scenes 7 to 12 (pit wall, fault, pit stop, boards, trophies, contact)
- `src/launch.js`: hold-to-launch rules and reaction timer
- `src/sound.js`: all sounds, generated in the browser (no audio files)
- `src/stage.js`: lights-on and glass-scan effects
- `src/car.js`: the car, modelled in code (no downloaded model)
- `src/track.js`: circuit 1028, stands, lights
- `src/path.js`: the real recorded laps, plus car 99's choreographed line
- `src/main.js`: cameras, text, scroll, quality settings

The contact form posts to `/api/contact`, which exists in the portfolio but not on this test page, so here it shows the "could not send" message.
