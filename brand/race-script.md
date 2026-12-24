# LIGHTS OUT: race script

**Shubham Ahuja, car 99.** Version 1, for approval. Nothing here is built yet.

## The story in one line

You arrive in a dark garage, get into car 99, race an AI that Shubham trained, and finish by talking to him on the radio.

## Rules for the whole site

- **Scroll moves the race.** Scrolling back rewinds it. Only the launch (scene 5) plays in real time.
- **Length:** about 90 seconds at a normal scroll.
- **Always on screen:** SA logo (top left), `SKIP TO RÉSUMÉ` and `SOUND OFF / ON` (top right), and a small track map showing your position (bottom right). Click a corner on the map to jump there.
- **Sound starts off.** Every spoken line also appears as text.
- **Colours:** racing red, carbon black, off-white. Each project adds one light colour of its own.
- **Two voices:** `ENGINEER` is the pit wall. `99` is Shubham. Lines stay short, like real radio.
- **Every number comes from the résumé.** Nothing is rounded up.

---

## Scene 0. Five lights (loading)

**We see:** Black screen. Five round lamps. Each turns red as another fifth of the site loads, so this is a true loading bar.

**Camera:** Still.

**Text:**
> SA / 99
> Best with sound. `TURN SOUND ON`

**Sound:** One low click per lamp, if sound is on.

**Into the next scene:** All five go out together. Darkness. One tube light flickers.

---

## Scene 1. The garage (who I am)

**We see:** Tube lights come on one at a time, back to front. First the rear wing, then the car's spine, then Shubham in a red race suit, helmet under one arm. He looks up at the camera.

**Camera:** Starts at floor level behind the rear tyre. Slides along the car and rises to Shubham at chest height.

**Text:**
> **SHUBHAM AHUJA**
> AI Engineer. Car 99.
>
> I build AI agents, and I test whether they actually work.
>
> Delhi, India. B.Tech in AI & Data Science, 2023 to 2027.

**Small line at the bottom:** `Scroll to start the race`

**Sound:** Tube light hum, a wheel gun in the distance.

**Interaction:** His head follows the cursor slightly.

---

## Scene 2. The scan (Vehicle Intelligence Console)

**We see:** A line of white light sweeps the car from nose to tail. Behind it, the bodywork turns to glass and shows the parts inside. Labels attach to parts with a plus or minus, like the value drivers in the real app.

**Camera:** One slow half circle around the car, from high to low.

**Text:**
> **VEHICLE INTELLIGENCE CONSOLE**
> What is a used car worth, and why?
>
> It prices the car, then shows what pushed the price up or down.
>
> R² **0.9504** | Average error **£1,438** | Trained on **25,700** UK listings
>
> Next.js 15, FastAPI, scikit-learn, SHAP
>
> `TRY IT LIVE` `SEE THE CODE`

**Interaction:** Hover a part to see whether it raises or lowers value. These labels are marked `Illustration`; the real numbers are in the live app.

**Into the next scene:** The light reaches the tail, the body turns solid red again, and Shubham lifts his helmet.

---

## Scene 3. Helmet on

**We see:** He turns the helmet once, so the SA mark catches the light, and lowers it over his head.

**Camera:** Moves toward his face. As the helmet comes down, the camera passes **through the visor and is now inside**, looking out. The visor snaps shut.

**Text:** Drawn on the inside of the visor, one line at a time:
> DRIVER: AHUJA
> CAR: 99
> SPECIALTY: MULTI-AGENT SYSTEMS, LLMs, REINFORCEMENT LEARNING
> RADIO CHECK

**Radio:**
> ENGINEER: Radio check, 99.
> 99: Loud and clear.

**Sound:** The garage goes muffled. We hear breathing.

---

## Scene 4. Into the car

**We see:** Five fast cuts, on the beat:
1. A boot steps onto the seat.
2. Gloves grip the halo.
3. He drops into the cockpit.
4. The steering wheel clicks into place.
5. A thumb presses START. The wheel's screen lights up with **99**.

**Camera:** A new close-up for each cut. The last one stays in the cockpit as the garage door rises and daylight pours in.

**Text:** None. The car speaks here.

**Sound:** Click. Click. Engine.

**Why cuts:** Filming the whole climb in one shot is the hardest animation in the project. Cuts look better and cost less.

---

## Scene 5. The grid (the launch)

**We see:** Car 99 rolls to its grid box at dusk under floodlights. Beside it is a see-through white car with no driver: **the ghost** (the 400K agent).

**Camera:** From high above the grid down to eye level behind car 99.

**Text:**
> Your rival is an AI.
> Shubham trained it.
>
> **HOLD** to build revs. **RELEASE** when the lights go out.

**What happens:** Hold the mouse, a finger or the space bar. Five red lights come on, then go out after a random wait.

| Visitor does this | Screen says |
|---|---|
| Releases after lights out | `REACTION 0.284 s` and the car launches |
| Releases too early | `JUMP START. We'll let that one go.` and the car launches |
| Does nothing for 6 seconds, or keeps scrolling | The car launches by itself |

**Radio:**
> ENGINEER: Lights out. Go, go, go.

**Camera at launch:** The view widens, the car squats, tyres smoke, and we are pulled along behind it.

**Rule:** Nobody ever gets stuck here.

---

## Scene 6. Turns 1 to 4: the rival (RaceMind AI, the headline)

**We see:** A real RaceMind circuit (track 1028) and four see-through cars, each driving a **real recorded lap** by one of Shubham's agents after a different amount of training. They are separate runs with the same setup, so we never call them one agent growing up:
- **Untrained:** crawls forward and never makes the first corner.
- **100,000 steps:** flat out, gets through the first corner, then loses it and spins off.
- **400,000 steps:** fast and clean. A full lap in **14.5 seconds**.
- **900,000 steps:** calmer and wider. It gets all the way round in about **21 seconds**.

**Camera:** Helicopter shot for the crawl, trackside for the spin, wheel to wheel with the 400K car, then inside the 900K car. There we see the track as the AI does: a simple view from above.

**Text, one line per car:**
> At first it could barely move.
> Then it found the throttle. Too much of it.
> Then, one perfect lap.
> But one lap proves nothing. So he tested it on 30 tracks.
>
> **RACEMIND AI**
> A research platform that trains racing agents and tests whether each change truly helps.
>
> The fast one averaged **386**. The steady one averaged **598.42**. He published the steady one.
>
> *(small print)* 30 fixed test runs. Baseline 95% CI 544.78 to 652.05.
> These ghosts are real laps by Shubham's agents.

**Then three cars slow and park at the side of the track:**
> **3 experiments. 3 regressions. All published.**
> Longer training, learning rate decay, frame stacking. None beat the baseline, and the write-up says so.
>
> PPO, Stable-Baselines3, Gymnasium, PyTorch
>
> `WATCH IT DRIVE` `SEE THE CODE`

**Radio:**
> ENGINEER: Who taught that thing to drive?
> 99: I did.

**The special part:** Tested on 24 December 2026. The laps are recorded in `ghost-laps/ghosts_1028.json`. We never say an agent "completed" an official lap except the 400K one: the 900K car went all the way round but ran wide, so the simulator did not credit every section.

---

## Scene 7. The straight: the pit wall (Upthrust.io)

**We see:** The car reaches the main straight. The pit wall fills one side: three stations, each run by a team of glowing AI agents. Streams of light flow from hundreds of small ad screens into the agents and come out as one clean line that feeds car 99.

**Camera:** Rides low beside the car, then swings over the pit wall to look down on the agents working.

**Text:**
> **AI ENGINEER INTERN, UPTHRUST.IO**
> Jun 2025 to Sep 2025
>
> **3** multi-agent systems reading **500+** ad campaigns a day.
> **65%** less time spent on manual analysis.
> **10K+** metrics a day through Google Ads pipelines.
> **200+** automated processes a month across **6+** platforms.
>
> CrewAI, Claude via MCP, n8n, Google Ads API

**Radio:**
> ENGINEER: Three agent teams on the wall. They already have your strategy.

---

## Scene 8. The fault (Anomaly Detection Pipeline)

**We see:** At full speed, the picture tears. Colours split. The track ahead breaks into a map of glowing points, thousands of them, all white. One turns red. The view follows a thread from that point back to the car's rear left tyre.

**Camera:** Shakes, freezes, then flies out of the cockpit into the map of points and back to the tyre.

**Text:**
> SOMETHING IS WRONG.
>
> *(the red point is found)*
>
> **ANOMALY DETECTION PIPELINE**
> Finds the one bad signal among **100K+** events a day.
>
> Detection time: ~~2 hours~~ **4 minutes** | Precision **89%**
>
> Python, GeoPandas, TypeScript
>
> `SEE IT LIVE` `SEE THE CODE`

**Radio:**
> 99: Something's off at the rear.
> ENGINEER: Found it. Rear left. Box, box.

**Interaction:** The visitor can try to spot the red point before the system does.

---

## Scene 9. Pit stop (skills)

**We see:** Car 99 stops. Time slows almost to a halt. Four crew members bring four tyres, and each tyre wall carries a skill group.

**Camera:** Glides around the frozen pit stop, pausing at each wheel.

**Text on the four tyres:**

| Tyre | Skills |
|---|---|
| **AI & automation** | CrewAI, LangChain, Claude API, OpenAI API, n8n, MCP, RAG, reinforcement learning |
| **Languages** | Python, TypeScript, JavaScript, C++ |
| **Backend & data** | FastAPI, Node.js, PyTorch, Pandas, scikit-learn, PostgreSQL, MongoDB |
| **Frontend & DevOps** | Next.js, React, Tailwind CSS, Docker, Git, Vercel, Railway |

**Interaction:** Hover a skill and the scenes that used it light up on the track map.

**Into the next scene:** Time snaps back. Four wheel guns at once. The car drops and leaves.

---

## Scene 10. Final lap: the boards (the journey)

**We see:** Night now. Car 99 and the ghost side by side. Lit boards pass over the track like bridges.

**Camera:** Behind the car, low and fast. It slows a little at each board so people can read.

**Text, one board each:**
> **2023** Started B.Tech in AI & Data Science, ADGIPS Delhi
>
> **2025** AI Engineer Intern, Upthrust.io
>
> **NOV 2025** Published research on AI agents that run ad campaigns (IJPREMS)
>
> **2026** Head of AWAAZ, the college cultural society
>
> **SEP 2026** Operations Analyst Intern, Bonami Software. Fixing client software and building automations.
>
> **OCT 2026** 3 bug fixes merged into REA, an open source project

**The finish:** Car 99 beats the ghost to the line by a nose. Chequered flag. Sparks.

**Radio:**
> ENGINEER: That's P1. You beat your own AI.
> 99: Next version will be faster.

---

## Scene 11. Trophies

**We see:** The car stops under the podium lights. Helmet off, and he is smiling. Beside him is a shelf of trophies.

**Camera:** Mirrors scene 1: starts on the face, pulls back to show him, the car and the shelf.

**Text, one per trophy:**
> **Research paper:** AI Agent for Autonomous Digital Ad Campaign Management
> **ProoV certificates:** Predictive Maintenance, Automotive Safety, Machine Learning for Automotive
> **Smart India Hackathon 2026:** cleared the internal round and built the hardware with a Raspberry Pi and sensors
> **Hackathons:** Hack Quanta 2025, Build Wars, Vedathon

**Interaction:** Click a trophy to turn it around and open its link, where one exists.

---

## Scene 12. Team radio (contact)

**We see:** Shubham holds the radio out to the visitor. The rest goes dark.

**Camera:** Slow push to the radio until it fills the screen and becomes the contact panel.

**Text:**
> **YOUR TURN ON THE RADIO.**
> Hiring, building something, or just want to talk AI? Send a message.
>
> `Name` `Email` `Message` `SEND`
>
> `EMAIL` `LINKEDIN` `GITHUB` `DOWNLOAD RÉSUMÉ`

**After sending:**
> ENGINEER: Copy that. Message received.

**If sending fails:**
> ENGINEER: We lost you there. Try again, or email Shubham directly.

**Last line on the site:** `Race again?` It returns to the garage.

---

## The race engineer (AI chat)

A small radio button is available from scene 1 onward.

- **Opens with:** `I'm the AI race engineer. Ask me anything about Shubham's work.`
- **Suggested questions:** What did he build at Upthrust? / How does RaceMind work? / Is he open to work?
- **It only knows** the résumé and project pages. If the answer is not there: `I don't have that in my notes. Ask Shubham directly.`
- **It always says it is an AI** and never speaks as Shubham.

## Skip to résumé

One plain, fast page with no 3D: intro, projects with links, experience, skills, contact and the PDF. This is also what search engines read, and what opens on devices that cannot run 3D.

## Phones

- Same story and same words, with simpler models and one car on screen where possible.
- Hold-to-launch works with a thumb.
- Text sits in the lower third, clear of the car.

## Motion comfort

If a visitor's device asks for reduced motion, camera moves become gentle fades, and the shaking and flashing in scene 8 are removed.

---

## Approve or change

1. **The ending:** does 99 beat the AI, or does the AI win? The script has 99 win by a nose.
2. **Current job:** is it fine to name Bonami Software publicly?
3. **"Is he open to work?"** What should the engineer answer?
4. **Voices:** text only, or recorded? Your own voice for `99` would be the strongest choice.
5. **Evo Dash and Warehouse AI:** left out, because they are not on the résumé.
6. **Phone number:** left out of the site.
