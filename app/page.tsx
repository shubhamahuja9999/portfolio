import StartRace from "@/components/StartRace";

// The race draws itself: this is only the frame it fills in. Everything in here is
// updated by race/main.js, so keep it static and leave the ids alone.
export default function Page() {
  return (
    <>
      <noscript>
        <p className="noscript">
          The race needs JavaScript. <a href="/resume">Read the résumé instead</a>.
        </p>
      </noscript>
      <canvas id="gl" aria-label="Red number 99 race car on a night circuit, racing see-through ghost cars" />
      <div id="load">
        <span /><span /><span /><span /><span />
        <a className="skip" href="/resume">Skip to résumé</a>
      </div>
      <div id="tags" aria-hidden="true" />
      <header>
        <svg viewBox="0 0 186 100" aria-label="SA" />
        <div id="tools">
          <button id="look" type="button">Back to the race</button>
          <button id="sound" type="button" aria-pressed="false" aria-label="Sound is off">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9z" />
              <path className="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
              <path className="off" d="M16.5 9.5l5 5m0-5l-5 5" />
            </svg>
          </button>
          <a className="skip" href="/resume">Résumé</a>
        </div>
      </header>
      <section id="crumb" aria-live="polite" />
      <div id="wipe" aria-hidden="true" />
      <div id="veil" />
      <div id="hud" aria-live="polite" />
      <p id="radio" aria-live="polite" />
      <section id="launch" aria-live="polite">
        <h2 /><p />
        <div id="revs"><i /></div>
      </section>
      <div id="result" aria-live="polite" />
      <section id="copy" aria-live="polite">
        <h1>Shubham Ahuja</h1>
        <p className="big">AI engineer. I build AI agents, then test whether they really work.</p>
      </section>
      <nav id="track" aria-label="Scenes">
        <svg id="map" viewBox="0 0 220 170" aria-hidden="true" />
        <div id="stops" />
        <strong>Where to? <em>Click a sign</em></strong>
        <p><b id="here">Garage</b><span id="clock" /></p>
        <button id="menu" type="button" aria-label="Choose a scene" aria-expanded="false" aria-controls="list" />
      </nav>
      <ul id="list" />
      <p id="hint">
        <span className="keys">Scroll, or hold <kbd>Space</kbd>, to drive <kbd>←</kbd> <kbd>→</kbd> change scene <span className="more"><kbd>M</kbd> sound <kbd>L</kbd> look around</span></span>
        <span className="swipe">Swipe up to drive</span>
      </p>
      <section id="contact" aria-label="Contact">
        <h2>Your turn on the radio.</h2>
        <p>Hiring, building something, or just want to talk AI? Send a message.</p>
        <form>
          <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
          <label className="wide">Message<textarea name="message" rows={4} required maxLength={4000} /></label>
          <button type="submit">Send message</button>
        </form>
        <p id="note" role="status" />
        <nav>
          <a href="mailto:shubhamahuja9999@gmail.com">Email</a>
          <a href="https://linkedin.com/in/shubhamahuja99" target="_blank" rel="noopener">LinkedIn</a>
          <a href="https://github.com/shubhamahuja9999" target="_blank" rel="noopener">GitHub</a>
          <a href="/Shubham-Ahuja-Resume.pdf" download>Download résumé</a>
          <button id="again" type="button">Race again?</button>
        </nav>
      </section>
      <dialog id="viewer" aria-label="Certificate">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" />
        <p />
        <button type="button">Close</button>
      </dialog>
      <dialog id="board">
        <header>
          <div><h2 /><p /></div>
          <nav>
            <button className="more" type="button">See 5 side quests</button>
            <button className="shut" type="button">Back to the race</button>
          </nav>
        </header>
        <ol />
      </dialog>
      <main id="scroll" />
      <StartRace />
    </>
  );
}
