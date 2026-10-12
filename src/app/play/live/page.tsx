"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { readApiResponse } from "@/lib/client/api";

type Puzzle = { id: string; roomId: string; prompt: string; hintsAvailable: number };
type State = { title?: string; theme?: string; rooms?: { id: string; name: string }[]; puzzles?: Puzzle[]; solved?: string[]; currentPuzzle?: Puzzle; progress?: number; complete?: boolean; nickname?: string; hintLevel?: number };

export default function LivePlayPage() {
  const [game, setGame] = useState<State | null>(null);
  const [message, setMessage] = useState("Finding your place in the house…");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const response = await fetch("/api/play/state", { cache: "no-store" });
      const result = await readApiResponse<State>(response, "Your guest session could not be found.");
      setGame(result); setMessage("");
    } catch (e) { setMessage(e instanceof Error ? e.message : "The hunt is unavailable."); }
  }
  useEffect(() => { refresh(); }, []);

  const puzzles = game?.puzzles || [];
  const solved = game?.solved || [];
  const current = game?.currentPuzzle || puzzles.find(item => !solved.includes(item.id));
  const room = game?.rooms?.find(item => item.id === current?.roomId)?.name || "the next room";
  const percent = game?.progress ?? (puzzles.length ? Math.round(solved.length / puzzles.length * 100) : 0);

  async function send(path: string, body: object) {
    setBusy(true); setFeedback("");
    try {
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await readApiResponse<{ correct?: boolean; hint?: string }>(response, "The house could not process that.");
      if (path.endsWith("/answer")) {
        setFeedback(result.correct ? "The lock clicks open." : "The lock holds. Try again.");
        if (result.correct) { setAnswer(""); setHint(""); await refresh(); }
      } else setHint(result.hint || "Listen to the house and look again.");
    } catch (e) { setFeedback(e instanceof Error ? e.message : "Try again in a moment."); }
    setBusy(false);
  }

  return <><div className="demo-ribbon">LIVE HUNT · FOLLOW YOUR HOST'S ROOM RULES · GUESTS SEE APPROVED CLUES ONLY</div><div className="play-wrap"><div className="play-header"><span className="status-pill">Guest hunt</span><Link href="/play">Leave hunt →</Link></div><h1 className="play-title">{game?.title || "The house awaits"}</h1>{!game ? <div className="panel"><h2>Could not open your hunt</h2><p role="status">{message}</p><Link className="button button-outline" href="/play">Enter a code →</Link></div> : <><p className="play-subtitle">{game.nickname ? "Welcome, " + game.nickname + ". " : ""}Follow your host's approved clues from room to room.</p><div className="progress-track" role="progressbar" aria-label="Hunt progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="progress-fill" style={{width: percent + "%"}} /></div><div className="puzzle-card">{game.complete || !current ? <><span className="puzzle-meta">FINISHED</span><h2>Every door is open.</h2><p>Well played. Tell your host what you discovered.</p></> : <><span className="puzzle-meta">THE NEXT CLUE</span><h2>Look closely.</h2><div className="room-locator"><span aria-hidden="true">⌖</span> Head to {room}.</div><p>{current.prompt}</p><form onSubmit={(event: FormEvent) => { event.preventDefault(); if (answer.trim()) send("/api/play/answer", { puzzleId: current.id, answer: answer.trim() }); }}><label className="field-label" htmlFor="live-answer">Your answer</label><input className="text-input" id="live-answer" value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" /><div className="puzzle-actions"><button className="button button-primary" disabled={busy || !answer.trim()} type="submit">Try the lock →</button><button className="button button-outline" disabled={busy} onClick={() => send("/api/play/hint", { puzzleId: current.id })} type="button">Ask for a hint ✦</button></div></form>{feedback && <p className="answer-feedback" role="status">{feedback}</p>}{hint && <div className="hint-box" role="status"><strong>A whisper:</strong> {hint}</div>}</>}</div></>}</div></>;
}
