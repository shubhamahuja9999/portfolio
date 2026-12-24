# The race

The homepage. `app/page.tsx` holds the page frame and `components/StartRace.tsx` loads `main.js`.

- `main.js`: scroll, cameras, text, sound cues, quality settings
- `content.js`: words and pictures for projects, internships and certificates
- `garage.js`: scenes 1 to 4
- `track.js`, `path.js`: circuit 1028 and the real recorded laps from `ghost-laps/`
- `finale.js`: scenes 7 to 12 (pit wall, fault, pit stop, boards, trophies, contact)
- `car.js`: the car and its livery, modelled in code
- `person.js`, `driver.js`: the human body (skin, hair, beard, suit) and how it is posed. `public/person.bin` is made from
  MakeHuman's CC0 body by `brand/person/build_person.py`; hair and beard shapes are `scalpAt`, `beardAt` and `groom`
- `launch.js`: hold-to-launch rules and reaction timer
- `sound.js`: all sounds, generated in the browser
- `stage.js`, `decals.js`: lighting and scan effects, logo and lettering
- `race.css`: all styling

**Controls:** scroll or swipe, hold Space (or down) to drive, up to reverse, left and right to change scene, M for sound,
L to look around. The circuit in the corner is the menu; its signs are `SIGNS` in `main.js`. Projects and Internships open `BOARDS` from `content.js`.

The plain résumé is `public/resume.html`, served at `/resume`. After editing it, print it to A4 to remake
`public/Shubham-Ahuja-Resume.pdf`.

The contact form posts to `/api/contact`, which needs `RESEND_API_KEY` (in `.env.local` here, and in the
host's environment variables).

Story order is `ORDER` in `main.js` (project 3 is told before the internships). `CONTEXT` holds the line at the top of each scene;
AI cars and their labels show only inside the RaceMind scenes. Side quests are `LAPS` in `content.js`; they fill the board and the qualifying lap (story position 8 to 9). Wet asphalt, reflections and
floodlight haze run on stronger graphics cards only (`light` is false).
