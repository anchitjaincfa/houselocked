"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { readApiResponse } from "@/lib/client/api";

export default function JoinPage() {
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [status, setStatus] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const invitedCode = new URLSearchParams(window.location.search).get("code");
    if (invitedCode) setCode(invitedCode.toUpperCase());
  }, []);

  async function join(event: FormEvent) {
    event.preventDefault();
    if (!code.trim() || !nickname.trim()) { setStatus("Enter your code and a nickname to continue."); return; }
    if (code.trim().length < 6 || code.trim().length > 12) { setStatus("Invitation codes have 6–12 characters."); return; }
    setJoining(true);
    setStatus("");
    try {
      const response = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code.trim().toUpperCase(), nickname: nickname.trim() }) });
      await readApiResponse(response, "We could not find that hunt.");
      window.location.href = "/play/live";
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not join the hunt.");
      setJoining(false);
    }
  }

  return <>
    <section className="page-hero"><p className="section-kicker">THE INVITATION</p><h1>You're expected <em>inside.</em></h1><p>Have a code from your host? Enter it here. Keep your eyes open once you step through the door.</p></section>
    <section className="page-content"><div className="panel-grid"><form className="panel" onSubmit={join}><span className="status-pill">Guest entrance</span><h2>Join a house hunt</h2><label className="field-label" htmlFor="join-code">Invitation code</label><input className="text-input" id="join-code" value={code} onChange={event => setCode(event.target.value)} placeholder="E.g. MOON47" maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go" /><label className="field-label" htmlFor="nickname">Your nickname</label><input className="text-input" id="nickname" value={nickname} onChange={event => setNickname(event.target.value)} placeholder="What should the house call you?" maxLength={30} autoComplete="nickname" /><div style={{marginTop: 26}}><button className="button button-primary" disabled={joining} type="submit">{joining ? "Opening the door…" : "Enter the house"} <span aria-hidden="true">→</span></button></div>{status && <p className="form-error" role="alert">{status}</p>}<p className="muted-small">Your host controls the route. You will only see approved clues, room names, and hints.</p></form><aside className="panel"><span className="status-pill">No code? No problem.</span><h3>The sample house is open.</h3><p>Try a short, fictional hunt to see how Houselocked feels. Your progress stays on this device.</p><Link className="button button-outline" href="/play/demo">Enter the sample house <span aria-hidden="true">↗</span></Link></aside></div></section>
  </>;
}
