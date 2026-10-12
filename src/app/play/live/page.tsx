"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { readApiResponse } from "@/lib/client/api";

type Puzzle = { id: string; roomId: string; prompt: string; hintsAvailable: number };
type State = { title: string; nickname: string; solved: string[]; finished: boolean; fragments: Record<string, string>; puzzle: Puzzle | null; room?: { id: string; name: string } | null; progress: { solved: number; total: number } };
type AnswerResult = { correct: boolean; fragment?: string; finished?: boolean; attemptsRemaining?: number; cooldown?: boolean; message?: string };
type HintResult = { hint: string; hintsUsed: number };

export default function LivePlayPage() {
  const [game, setGame] = useState<State | null>(null);
  const [message, setMessage] = useState("Finding your place in the house…");
  const [loading, setLoading] = useState(true);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [hint, setHint] = useState("");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const response = await fetch("/api/play/state", { cache: "no-store" });
      const result = await readApiResponse<State>(response, "Your guest session could not be found.");
      setGame(result); setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The hunt is unavailable.");
    } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  const current = game?.puzzle;
  const percent = game?.progress.total ? Math.round(game.progress.solved / game.progress.total * 100) : 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!current || !answer.trim()) return;
    setBusy(true); setFeedback("");
    try {
      const response = await fetch("/api/play/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ puzzleId: current.id, answer: answer.trim() }) });
      const result = await readApiResponse<AnswerResult>(response, "The house could not check that answer.");
      if (result.correct) {
        setFeedback("The lock clicks open."); setAnswer(""); setHint(""); setHintsUsed(0); await refresh();
      } else {
        setFeedback(result.cooldown ? "Ask your host for help." : "The lock holds. " + (result.attemptsRemaining ?? 0) + " tries remain.");
      }
    } catch (error) { setFeedback(error instanceof Error ? error.message : "Try again in a moment."); }
    setBusy(false);
  }

  async function requestHint() {
    if (!current || hintsUsed >= current.hintsAvailable) return;
    setBusy(true); setFeedback("");
    try {
      const response = await fetch("/api/play/hint", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ puzzleId: current.id }) });
      const result = await readApiResponse<HintResult>(response, "That hint is unavailable.");
      setHint(result.hint); setHintsUsed(result.hintsUsed);
    } catch (error) { setFeedback(error instanceof Error ? error.message : "That hint is unavailable."); }
    setBusy(false);
  }

  return <>
    <div className="demo-ribbon">LIVE HUNT · FOLLOW YOUR HOST'S ROOM RULES · GUESTS SEE APPROVED CLUES ONLY</div>
    <div className="play-wrap">
      <div className="play-header"><span className="status-pill">Guest hunt</span><Link href="/play">Join another hunt →</Link></div>
      <h1 className="play-title">{game?.title || "The house awaits"}</h1>
      {loading ? <p className="loading" role="status">{message}</p> : !game ? <div className="panel"><h2>Could not open your hunt</h2><p role="alert">{message}</p><Link className="button button-outline" href="/play">Enter a code →</Link></div> : <>
        <p className="play-subtitle">Welcome, {game.nickname}. Follow your host's approved clues from room to room.</p><div className="callout" style={{marginBottom: 24}}><strong>Play safely.</strong> Use visible clues only. Do not climb, open cabinets, drawers, or closed doors, or move objects. Ask your host if you are unsure where to look.</div>
        {message && <p className="form-error" role="alert">{message}</p>}
        <div className="progress-track" role="progressbar" aria-label="Hunt progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="progress-fill" style={{ width: percent + "%" }} /></div>
        <div className="puzzle-card">
          {game.finished || !current ? <><span className="puzzle-meta">FINISHED</span><h2>Every door is open.</h2><p>Well played. Tell your host what you discovered.</p><div className="chip-row">{Object.entries(game.fragments).map(([id, letter]) => <span className="chip" key={id}>{letter}</span>)}</div></> :
            <><span className="puzzle-meta">CLUE {game.progress.solved + 1} OF {game.progress.total}</span><h2>Look closely.</h2><div className="room-locator"><span aria-hidden="true">⌖</span> {game.room ? "Head to the " + game.room.name + "." : "Follow this clue to the next room."}</div><p>{current.prompt}</p><form onSubmit={submit}><label className="field-label" htmlFor="live-answer">Your answer</label><input className="text-input" id="live-answer" value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" /><div className="puzzle-actions"><button className="button button-primary" disabled={busy || !answer.trim()} type="submit">Try the lock →</button><button className="button button-outline" disabled={busy || hintsUsed >= current.hintsAvailable} onClick={requestHint} type="button">Ask for a hint ✦</button></div></form>{feedback && <p className={"answer-feedback " + (feedback.startsWith("The lock clicks") ? "good" : "bad")} role="status">{feedback}</p>}{hint && <div className="hint-box" role="status"><strong>A whisper:</strong> {hint}</div>}</>}
        </div>
      </>}
    </div>
  </>;
}
