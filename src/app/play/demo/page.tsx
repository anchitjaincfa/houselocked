"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { readApiResponse } from "@/lib/client/api";

type Room = { id: string; name: string };
type Puzzle = { id: string; roomId: string; templateId: string; prompt: string; hintsAvailable: number };
type DemoState = { id: string; title: string; theme: string; rooms: Room[]; puzzles: Puzzle[]; note: string };
type Progress = { solved: string[]; hints: Record<string, number> };
const key = "houselocked:demo:progress";
const empty: Progress = { solved: [], hints: {} };

export default function DemoPage() {
  const [game, setGame] = useState<DemoState | null>(null);
  const [progress, setProgress] = useState<Progress>(empty);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(key) || "null"); if (saved && Array.isArray(saved.solved)) setProgress({ solved: saved.solved.filter((id: unknown) => typeof id === "string"), hints: saved.hints && typeof saved.hints === "object" ? saved.hints : {} }); } catch {}
    fetch("/api/demo/state")
      .then(response => readApiResponse<DemoState>(response, "The sample house is closed right now."))
      .then(data => { setGame(data); setProgress(previous => ({ ...previous, solved: previous.solved.filter(id => data.puzzles.some(puzzle => puzzle.id === id)) })); })
      .catch(e => setError(e instanceof Error ? e.message : "Could not open the sample house."));
  }, []);

  const currentIndex = game?.puzzles.findIndex(puzzle => !progress.solved.includes(puzzle.id)) ?? -1;
  const complete = Boolean(game && currentIndex === -1);
  const current = game && currentIndex >= 0 ? game.puzzles[currentIndex] : null;
  const roomName = current && game ? game.rooms.find(room => room.id === current.roomId)?.name || "The next room" : "";
  const percent = game?.puzzles.length ? Math.round(progress.solved.length / game.puzzles.length * 100) : 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!current || !answer.trim()) return;
    setBusy(true); setFeedback("");
    try {
      const response = await fetch("/api/demo/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ puzzleId: current.id, answer: answer.trim() }) });
      const data = await readApiResponse<{ correct: boolean }>(response, "Could not check that answer.");
      if (data.correct) {
        const next = { ...progress, solved: [...progress.solved, current.id] };
        setProgress(next); localStorage.setItem(key, JSON.stringify(next));
        setAnswer(""); setHint(""); setFeedback("The lock clicks open. On to the next clue.");
      } else setFeedback("The lock holds. Look around and try another answer.");
    } catch (e) { setFeedback(e instanceof Error ? e.message : "Could not check that answer."); }
    setBusy(false);
  }

  async function requestHint() {
    if (!current) return;
    const level = (progress.hints[current.id] || 0) + 1;
    if (level > current.hintsAvailable) return;
    setBusy(true);
    try {
      const response = await fetch("/api/demo/hint", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ puzzleId: current.id, level }) });
      const data = await readApiResponse<{ hint: string }>(response, "That hint is unavailable.");
      setHint(data.hint);
      const next = { ...progress, hints: { ...progress.hints, [current.id]: level } };
      setProgress(next); localStorage.setItem(key, JSON.stringify(next));
    } catch (e) { setFeedback(e instanceof Error ? e.message : "That hint is unavailable."); }
    setBusy(false);
  }

  function restart() {
    localStorage.removeItem(key); setProgress(empty); setAnswer(""); setFeedback(""); setHint("");
  }

  return <>
    <div className="demo-ribbon">SAMPLE HOUSE · FICTIONAL ROOM DETAILS · PROGRESS SAVED ONLY IN THIS BROWSER</div>
    <div className="play-wrap">
      <div className="play-header"><span className="status-pill">Guest preview</span><Link href="/play">Have a join code? →</Link></div>
      <h1 className="play-title">{game?.title || "The House at Midnight"}</h1>
      <p className="play-subtitle">{game?.note || "Follow the clues through a fictional home. Every answer unlocks the next step."}</p><div className="callout" style={{marginBottom: 20}}><strong>In a real home:</strong> Use visible clues only. Never climb, open cabinets, drawers, or closed doors, or move objects. Ask the host for help.</div>
      {error ? <div className="panel"><h2>The door is stuck</h2><p role="alert">{error}</p><Link className="button button-outline" href="/">Return home →</Link></div> : !game ? <p className="loading" role="status">Lighting the lanterns…</p> : <>
        <div className="progress-track" role="progressbar" aria-label="Hunt progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="progress-fill" style={{width: percent + "%"}} /></div>
        <div className="puzzle-layout">
          <aside className="room-rail"><h2>The route</h2>{game.puzzles.map((puzzle, index) => { const done = progress.solved.includes(puzzle.id); return <div className={"room-item" + (index === currentIndex ? " active" : "") + (done ? " done" : "")} key={puzzle.id}><span className="room-icon">{done ? "✓" : index + 1}</span><span>{game.rooms.find(room => room.id === puzzle.roomId)?.name || "Room"}</span></div>; })}</aside>
          <div className="puzzle-card">
            {complete ? <><span className="puzzle-meta">THE FINAL DOOR</span><h2>You made it through.</h2><p>The house has told its story, and you followed every clue. Happy Halloween.</p><div className="puzzle-actions"><button className="button button-outline" onClick={restart}>Play again ↺</button><Link className="button button-primary" href="/create">Make your own hunt ↗</Link></div></> :
            current ? <><span className="puzzle-meta">CLUE {currentIndex + 1} OF {game.puzzles.length}</span><h2>Look closely.</h2><div className="room-locator"><span aria-hidden="true">⌖</span> Head to the {roomName}.</div><p>{current.prompt}</p><form onSubmit={submit}><label className="field-label" htmlFor="demo-answer">Your answer</label><input className="text-input" id="demo-answer" value={answer} onChange={event => setAnswer(event.target.value)} placeholder="What did you find?" autoComplete="off" /><div className="puzzle-actions"><button className="button button-primary" disabled={busy || !answer.trim()} type="submit">Try the lock <span aria-hidden="true">→</span></button><button className="button button-outline" disabled={busy || (progress.hints[current.id] || 0) >= current.hintsAvailable} onClick={requestHint} type="button">A little hint <span aria-hidden="true">✦</span></button></div></form>{feedback && <p className={"answer-feedback " + (feedback.startsWith("The lock clicks") ? "good" : "bad")} role="status">{feedback}</p>}{hint && <div className="hint-box" role="status"><strong>Whisper from the house:</strong> {hint}</div>}<p className="muted-small" style={{marginTop: 28}}>Sample clues refer to fictional objects. No photos are shown to guests.</p></> : null}
          </div>
        </div>
      </>}
    </div>
  </>;
}
