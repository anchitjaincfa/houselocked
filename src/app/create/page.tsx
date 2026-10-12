"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Capabilities = { mode: "demo" | "manual" | "vision"; storage: boolean; vision: boolean; persistence: boolean };

export default function CreatePage() {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [status, setStatus] = useState("Checking service readiness…");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch("/api/capabilities")
      .then(async response => {
        if (!response.ok) throw new Error("Could not check service readiness.");
        return response.json() as Promise<Capabilities>;
      })
      .then(data => { setCapabilities(data); setStatus(""); })
      .catch(() => setStatus("Live creation is not available right now."));
  }, []);

  const ready = Boolean(capabilities?.persistence && capabilities?.storage);
  async function createHunt() {
    setCreating(true);
    setStatus("");
    try {
      const response = await fetch("/api/games", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error === "service_unavailable" ? "Live creation needs a connected private store. Try the playable sample while setup is completed." : result.message || "Could not create a hunt.");
      if (!result.gameId || !result.hostToken) throw new Error("The host session was incomplete.");
      sessionStorage.setItem("houselocked:host:" + result.gameId, result.hostToken);
      window.location.href = "/host/" + encodeURIComponent(result.gameId);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not create a hunt.");
      setCreating(false);
    }
  }

  return <>
    <section className="page-hero"><p className="section-kicker">FOR THE KEEPERS OF THE HOUSE</p><h1>Set the scene. <em>Weave the mystery.</em></h1><p>You know what makes your house memorable. Houselocked gives those details a path, a rhythm, and a little Halloween magic.</p></section>
    <section className="page-content"><div className="panel-grid">
      <div className="panel">
        <span className={"status-pill" + (ready ? " ready" : "")}>{ready ? "Live host setup ready" : "Preview experience"}</span>
        <h2>Make your own house hunt</h2>
        <p>Start with 10–15 photos, check the rooms and objects we find, then choose a five, eight, or twelve puzzle route. You approve the finished clues before inviting guests.</p>
        <ol className="workflow-list">
          <li><span>1</span><div><strong>Map the real rooms</strong><p>Photograph the spaces guests can enter. Keep private rooms out of your route.</p></div></li>
          <li><span>2</span><div><strong>Confirm the facts</strong><p>Suggestions are a starting point. Edit names, objects, and room details yourself.</p></div></li>
          <li><span>3</span><div><strong>Review the trail</strong><p>The puzzle sequence is assembled from tested templates. Adjust it before publishing.</p></div></li>
          <li><span>4</span><div><strong>Run the night</strong><p>Share the join code, check progress, and guide guests from the host dashboard.</p></div></li>
        </ol>
        {ready ? <button className="button button-primary" onClick={createHunt} disabled={creating}>{creating ? "Opening your house…" : "Start a new hunt"} <span aria-hidden="true">↗</span></button> : <div className="callout"><strong>Live creation is being prepared.</strong> The sample hunt is playable now. Photo upload and publishing require a connected private store, so this preview does not pretend to save your house.</div>}
        {status && <p className={ready ? "form-error" : "muted-small"} role="status">{status}</p>}
      </div>
      <aside className="panel"><span className="status-pill">A note on privacy</span><h3>Your home stays yours.</h3><p>Guest clues use approved room names and facts. Uploaded interior photos are for the host workflow and stay out of guest puzzle screens by default.</p><div className="chip-row"><span className="chip">Host reviewed</span><span className="chip">Room to room</span><span className="chip">Phone friendly</span></div><div style={{marginTop: 34}} className="callout callout-dark"><strong>Want to see the feeling first?</strong><br />Step into a fictional sample home and solve a short Halloween route.</div><div style={{marginTop: 22}}><Link className="button button-outline" href="/play/demo">Play the sample <span aria-hidden="true">→</span></Link></div></aside>
    </div></section>
  </>;
}
