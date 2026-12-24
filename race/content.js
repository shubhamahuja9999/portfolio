// The words and pictures for projects, internships and certificates.
const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const facts = (list) => `<dl class="facts">${list.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join("")}</dl>`;

export const PROJECTS = {
  vehicle: { n: 1, name: "Vehicle Intelligence Console", what: "Prices a used car, then shows exactly what pushed the price up or down.", facts: [["0.9504", "R² score"], ["£1,438", "average error"], ["25,700", "UK listings used"]], did: "Full-stack app with a what-if simulator, depreciation curves and side-by-side comparison.", stack: "Next.js 15, FastAPI, scikit-learn, SHAP", img: "vehicle", live: "https://carml-tau.vercel.app/", code: "https://github.com/shubhamahuja9999/ML-Automotive" },
  racemind: { n: 2, name: "RaceMind AI", what: "Trains AI drivers, then tests whether each change really makes them better.", facts: [["598.42", "baseline mean reward"], ["30", "fixed test tracks"], ["3", "experiments published"]], did: "Every experiment changes one thing and gets an automatic verdict. All three did worse than the baseline, and the write-up says so.", stack: "PPO, Stable-Baselines3, Gymnasium, PyTorch, Python", img: "racemind", live: "https://race-mind-ai-mrzw.vercel.app/", code: "https://github.com/shubhamahuja9999/RaceMind-AI" },
  anomaly: { n: 3, name: "Anomaly Detection Pipeline", what: "Watches live location data and raises an alert when something looks wrong. The demo protects endangered species.", facts: [["4 min", "to detect, down from 2 hours"], ["89%", "precision"], ["100K+", "events a day"]], did: "A team project: a spatial analysis layer plus a real-time dashboard with automatic alerts.", stack: "Python, GeoPandas, TypeScript", img: "anomaly", live: "https://anomalyy.vercel.app/", code: "https://github.com/shubhamahuja9999/anomaly-detection-pipeline" },
};
/** Fetch the pictures before anyone reaches them: projects first, then certificate previews. The list keeps them in memory. */
const early = [];
export function preloadPictures() {
  const get = (src) => { const i = new Image(); i.decoding = "async"; i.src = src; early.push(i); return i.decode().catch(() => {}); };
  return Promise.all(Object.values(PROJECTS).map((p) => get(`/projects/${p.img}.webp`))).then(() => { if (!navigator.connection?.saveData) Object.keys(CERTS).forEach((id) => get(`/certificates/${id}-small.webp`)); });
}
/** Small label above a heading, so every scene says what it belongs to. */
export const inProject = (k, html) => html; // the line at the top of the screen names the project
export const projectCard = (k, note = "") => { const p = PROJECTS[k]; return `<article class="card"><div><p class="kind">Project ${p.n} of 3</p><h2>${p.name}</h2><p class="big">${p.what}</p>${facts(p.facts)}<p>${p.did}</p><p class="stack">${p.stack}</p><nav>${link("Open live demo", p.live)}${link("See the code", p.code)}</nav>${note}</div><a class="screen" href="${p.live}" target="_blank" rel="noopener"><img src="/projects/${p.img}.webp" alt="${p.name}, the running app" width="1280" height="800" /></a></article>`; };

export const CERTS = {
  ijprems: "IJPREMS certificate of publication, 18 November 2025", "proov-automotive": "ProoV: Machine Learning for Automotive, 15 June 2026", "proov-automotive-safety": "ProoV: Machine Learning for Automotive Safety, 6 July 2026", "proov-predictive-maintenance": "ProoV: Predictive Maintenance, July 2026",
  "hack-quanta": "Hack Quanta 2025, JIMS EMTC", "build-wars": "Build Wars E-Summit, MAIT, 27 March 2025", vedathon: "Vedathon, Geek Room at Opstree Global", deloitte: "Deloitte Technology Job Simulation, 30 March 2026", krutrim: "Krutrim Insights: Project Building Session", upthrust: "Upthrust.io internship completion certificate, 16 September 2025",
};
export const certButtons = (ids) => (ids.length ? `<div class="certs">${ids.map((id) => `<button type="button" class="cert" data-cert="${id}"><img src="/certificates/${id}-small.webp" alt="${CERTS[id]}" /></button>`).join("")}</div><small>Tap to read it full size.</small>` : "");
export const TROPHIES = [
  ["Research paper", "AI Agent for Autonomous Digital Ad Campaign Management: Multi-Agent Systems &amp; LLMs for Real-Time Optimization", "IJPREMS, peer reviewed. Vol. 05, Issue 11, Nov 2025.", ["ijprems"]],
  ["ProoV certificates", "Machine Learning for Automotive. Automotive Safety. Predictive Maintenance.", "June and July 2026.", ["proov-automotive", "proov-automotive-safety", "proov-predictive-maintenance"]],
  ["Smart India Hackathon 2026", "Cleared the internal round and built the hardware with a Raspberry Pi and sensors.", "Team Citadel.", []],
  ["Hackathons", "Hack Quanta 2025, Build Wars and Vedathon.", "", ["hack-quanta", "build-wars", "vedathon"]],
  ["Training", "Deloitte Technology Job Simulation and Krutrim Insights Project Building Session.", "", ["deloitte", "krutrim"]],
  ["Open source", "3 bug fixes merged into REA (Reverse Engineer Anything).", "October 2026.", [], ["See the fixes", "https://github.com/morluto/rea/pulls?q=is:pr+is:merged+author:shubhamahuja9999"]],
];
export const trophyCopy = ([a, b, c, ids, l]) => `<h2>${a}</h2><p class="big">${b}</p>${c ? `<p>${c}</p>` : ""}${certButtons(ids)}${l ? `<nav>${link(...l)}</nav>` : ""}`;

const job = (n, company, role, when, points, extra = "") => `<article class="job"><p class="kind">Internship ${n} of 2</p><h2>${company}</h2><p class="big">${role}</p><p class="stack">${when}</p><ul>${points.map((x) => `<li>${x}</li>`).join("")}</ul>${extra}</article>`;
export const UPTHRUST = job(1, "Upthrust.io", "AI Engineer Intern", "Jun 2025 to Sep 2025", ["Built 3 multi-agent systems reading 500+ ad campaigns a day", "Cut manual analysis time by 65%", "Ran 200+ automated processes a month across 6+ platforms"], `<p class="stack">CrewAI, Claude via MCP, n8n, Google Ads API</p>${certButtons(["upthrust"])}`);
export const BONAMI = job(2, "Bonami Software", "Operations Analyst Intern", "Sep 2026 to present", ["Works directly with clients and fixes their software issues, including major bugs", "Adds features and builds automations in the client's platform", "Plans improvements with stakeholders and developers"]);

// Everything of one kind on one board, set out like cars on a starting grid
const slot = (n, body, scene, wide = "", label = `P${n + 1}`) => `<li class="slot ${wide}" style="--n:${n}"><span class="pos">${label}</span>${body}<button type="button" class="watch" data-scene="${scene}">Watch it on track</button></li>`;
// Side quests: [name, what it does, a true number, what the number is, stack, repository]
export const LAPS = [
  ["Failed Payment Recovery Agent", "Finds out why a payment failed, takes one safe action to win it back, and logs every step. Built for the Razorpay AI Buildathon.", "208", "automated tests", "Node.js, Razorpay test API, webhooks", "paymentrecovery"],
  ["ClarityLens", "A Chrome extension for people with ADHD that predicts when attention is drifting. It runs on the device, so no browsing data leaves it.", "< 3 KB", "model size, trained on synthetic data", "TensorFlow.js, Chrome extension", "Clarity-Lens-ML-model"],
  ["Warehouse Intelligence Platform", "Upload orders and stock files. It forecasts demand, flags stock that isn't selling and suggests where each item should sit.", "6", "analytics modules", "FastAPI, pandas, scikit-learn, JavaScript", "warehouse_ai_platform"],
  ["Urban Policy Simulation", "Tests city policies on simulated residents. A team project: I built the agent behaviour module, including metro and bus agents.", "10", "commits to the agent module", "Python, agent-based simulation", "urban-policy-simulation"],
  ["Game Recommender", "Suggests games by matching their descriptions and weighing in how popular they are.", "TF-IDF", "and cosine similarity", "Python, scikit-learn, pandas", "recommendor-system"],
];
const lap = ([name, what, num, label, stack, repo], i) => `<li class="lap" style="--n:${i}"><span class="pos">Q${i + 1}</span><div class="who"><h3>${name}</h3><p>${what}</p><p class="stack">${stack}</p></div><p class="time"><b>${num}</b>${label}</p><nav>${link("See the code", `https://github.com/shubhamahuja9999/${repo}`)}</nav></li>`;
export const BOARDS = {
  "Side quests": ["Qualifying: side quests", "Smaller projects from my GitHub, set out like a qualifying screen. The numbers come from each project.", LAPS.map(lap).join("")],
  Projects: ["Projects", "Three working apps. Open any of them, or see the side quests from qualifying.", [["vehicle", "Vehicle Console"], ["racemind", "RaceMind AI"], ["anomaly", "Anomaly Detection"]].map(([k, scene], i) => { const p = PROJECTS[k]; return slot(i, `<a class="shot" href="${p.live}" target="_blank" rel="noopener"><img src="/projects/${p.img}.webp" alt="${p.name}, the running app" width="1280" height="800" /></a><h3>${p.name}</h3><p>${p.what}</p>${facts(p.facts.slice(0, 2))}<p class="stack">${p.stack}</p><nav>${link("Open live demo", p.live)}${link("See the code", p.code)}</nav>`, scene); }).join("")],
  Internships: ["Internships", "Two teams, two seasons.", [[UPTHRUST, "Upthrust", "2025"], [BONAMI, "Bonami", "2026, now"]].map(([html, scene, year], i) => slot(i, html, scene, "wide", year)).join("")],
};

/** One side quest, as the panel beside its trackside screen. */
export const lapCard = ([name, what, num, label, stack, repo], i) => `<article class="job quest"><p class="q">Side quest ${i + 1} of ${LAPS.length}</p><h2>${name}</h2><p class="big">${what}</p><p class="time"><b>${num}</b> ${label}</p><p class="stack">${stack}</p><nav>${link("See the code", `https://github.com/shubhamahuja9999/${repo}`)}</nav></article>`;
