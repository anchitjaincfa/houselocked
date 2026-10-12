"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type HostGame = { id?: string; title?: string; status?: string; theme?: string; photos?: unknown[]; facts?: unknown[]; puzzles?: unknown[]; joinCode?: string; guestLink?: string };

export default function HostPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [game, setGame] = useState<HostGame | null>(null);
  const [message, setMessage] = useState("Opening the host room…");

  useEffect(() => {
    const token = sessionStorage.getItem("houselocked:host:" + id);
    if (!token) { setMessage("This host link needs the original browser session. Open the host link provided when you created the hunt."); return; }
    fetch("/api/games/" + encodeURIComponent(id), { headers: { "x-host-token": token } })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "The host session could not be opened.");
        return result as HostGame;
      })
      .then(result => { setGame(result); setMessage(""); })
      .catch(error => setMessage(error instanceof Error ? error.message : "Host session unavailable."));
  }, [id]);

  return <>
    <section className="page-hero"><p className="section-kicker">HOST CONTROL ROOM</p><h1>{game?.title || "Behind the locked door"}</h1><p>Review the rooms, clues, and guest experience before the night begins.</p></section>
    <section className="page-content"><div className="panel-grid"><div className="panel">
      <span className="status-pill">{game?.status || "Host session"}</span>
      {game ? <><h2>Your hunt at a glance</h2><p>Theme: {game.theme || "Halloween"}</p><div className="chip-row"><span className="chip">{game.photos?.length || 0} photos</span><span className="chip">{game.facts?.length || 0} confirmed facts</span><span className="chip">{game.puzzles?.length || 0} puzzles</span></div>{game.joinCode && <div className="callout" style={{marginTop: 25}}><strong>Join code: {game.joinCode}</strong><br />{game.guestLink || "Share the code with guests."}</div>}<p className="muted-small" style={{marginTop: 25}}>The full editor becomes available when private storage and host session services are connected.</p></> : <><h2>Host session unavailable</h2><p role="status">{message}</p><Link className="button button-outline" href="/create">Back to host setup →</Link></>}
    </div><aside className="panel"><h3>Before the doors open</h3><ol className="workflow-list"><li><span>1</span><div><strong>Confirm rooms and objects</strong><p>Nothing uncertain should become a clue.</p></div></li><li><span>2</span><div><strong>Walk the route</strong><p>Check every answer from the guest's point of view.</p></div></li><li><span>3</span><div><strong>Share only the guest link</strong><p>Keep host controls and interior photos private.</p></div></li></ol></aside></div></section>
  </>;
}
