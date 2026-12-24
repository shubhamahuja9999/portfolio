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
        <nav id="chapters" aria-label="Scenes" />
        <div id="tools">
          <button id="sound" type="button" aria-pressed="false">Sound off</button>
          <button id="look" type="button">Look around</button>
          <a className="skip" href="/resume">Skip to résumé</a>
        </div>
      </header>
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
        <p>AI Engineer. Car 99.</p>
      </section>
      <aside>
        <div id="clock" />
        <svg id="map" viewBox="0 0 220 170" aria-hidden="true" />
      </aside>
      <p id="hint">Scroll, or press Play. Best with sound on.</p>
      <div id="drive" role="group" aria-label="Story controls">
        <button id="prev" type="button">Back</button>
        <button id="play" type="button" aria-pressed="false">Play</button>
        <button id="next" type="button">Next</button>
      </div>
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
      <main id="scroll" />
      <StartRace />
    </>
  );
}
