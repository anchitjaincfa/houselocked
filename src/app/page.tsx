import Link from "next/link";

const steps = [
  { number: "01", title: "Show us the house", copy: "Add 10–15 photos so your rooms and memorable objects can shape the hunt." },
  { number: "02", title: "Make it yours", copy: "Confirm what is really there. Review every clue before it reaches a guest." },
  { number: "03", title: "Open the door", copy: "Share one join code. Guests solve their way from room to room on their phones." },
];

export default function Home() {
  return <>
    <section className="hero"><div className="hero-grain" aria-hidden="true" /><div className="hero-inner"><div className="eyebrow"><span className="eyebrow-dot" /> HALLOWEEN, REIMAGINED AT HOME</div><h1>Your house has <em>secrets.</em><br />Let them find out.</h1><p className="hero-copy">Turn the rooms you know into a room-to-room mystery. Build it with your own details, then invite friends to unlock the night.</p><div className="button-row"><Link className="button button-primary" href="/create">Create a hunt <span aria-hidden="true">↗</span></Link><Link className="button button-ghost" href="/play/demo">Explore the sample hunt <span aria-hidden="true">→</span></Link></div><div className="hero-note"><span className="note-star">✳</span> Designed for one home. Played together in person.</div></div><div className="hero-art" aria-hidden="true"><div className="moon" /><div className="house-roof" /><div className="house-main"><div className="window window-one" /><div className="window window-two" /><div className="house-door" /></div><div className="foreground" /><span className="art-caption">THE HOUSE IS WAITING</span></div></section>
    <section className="marquee" aria-label="How it feels"><span>THE CLUE IS IN THE ROOM</span><span>✦</span><span>EVERY DOOR TELLS A STORY</span><span>✦</span><span>THE CLUE IS IN THE ROOM</span></section>
    <section className="content-section intro-section"><div><p className="section-kicker">A NEW KIND OF HOUSE HUNT</p><h2>Somewhere between a party game and a <em>good ghost story.</em></h2></div><p className="section-lead">No printed packets to lose. No imaginary castle to picture. The puzzles live where your guests are standing, in the details of your actual home.</p></section>
    <section className="steps-section"><div className="section-heading"><p className="section-kicker">THE RITUAL</p><h2>From ordinary home<br />to <em>extraordinary night.</em></h2></div><div className="steps-grid">{steps.map(step => <article className="step-card" key={step.number}><span className="step-number">{step.number}</span><div className="step-rule" /><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div></section>
    <section className="feature-band"><div className="feature-emblem" aria-hidden="true">✦</div><div><p className="section-kicker">HOSTS STAY IN CONTROL</p><h2>Every twist is yours to approve.</h2><p>Photo suggestions help you start, but you confirm the facts and review the final route. Guests receive clues and room names. Your interior photos stay out of the guest view.</p></div><Link className="text-link" href="/create">See the host flow →</Link></section>
    <section className="closing-cta"><p className="section-kicker">THE FIRST DOOR IS OPEN</p><h2>Care to come <em>inside?</em></h2><p>Try a short sample hunt now. No code or setup needed.</p><Link className="button button-primary" href="/play/demo">Play the sample hunt <span aria-hidden="true">↗</span></Link></section>
  </>;
}
