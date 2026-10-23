"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import styles from "./kit.module.css";

type Game = { id: string; title: string; status: string; joinCode?: string | null; compiledId?: string | null };
type Fact = { id: string; room_id: string; room_name: string; label: string; locator: string };
type HostPuzzle = { id: string; roomId: string; templateId: string; prompt: string; answer: string; hints: string[]; factIds: string[] };
type Kit = { game: Game; facts: Fact[]; puzzles: HostPuzzle[]; current: boolean };
type PrintMode = "guest" | "host" | null;

function messageFrom(data: Record<string, unknown>, fallback: string): string {
  const nested = data.error && typeof data.error === "object" ? data.error as Record<string, unknown> : null;
  const value = nested?.message ?? data.message;
  return typeof value === "string" ? value : fallback;
}

export default function PrintKitPage() {
  const { id } = useParams<{ id: string }>();
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [printMode, setPrintMode] = useState<PrintMode>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true); setError(""); setKit(null);
      const fragment = new URLSearchParams(window.location.hash.slice(1)).get("t");
      if (fragment) {
        try { window.sessionStorage.setItem("houselocked:host:" + id, fragment); } catch { /* link still works in this tab */ }
        window.history.replaceState(null, "", window.location.pathname);
      }
      let saved: string | null = null;
      try { saved = window.sessionStorage.getItem("houselocked:host:" + id); } catch { /* private mode */ }
      const token = fragment || saved;
      if (!token) { if (alive) { setError("Open your private host link first, then return to this kit."); setLoading(false); } return; }
      async function get(path: string) {
        const response = await fetch("/api/games/" + encodeURIComponent(id) + path, {
          headers: { "x-host-token": token as string }, cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(messageFrom(data, "Could not load your kit."));
        return data;
      }
      try {
        const host = await get("");
        const game = host.game as Game;
        if (!game.compiledId) throw new Error("Assemble and review a route in the host studio before printing.");
        const compiled = await get("/compile?compiledId=" + encodeURIComponent(game.compiledId));
        if (!compiled.current) throw new Error("Your house facts changed. Reassemble the route before printing.");
        if (!alive) return;
        setKit({ game, facts: host.facts as Fact[], puzzles: compiled.hostPuzzles as HostPuzzle[], current: true });
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "Could not load your kit.");
      } finally { if (alive) setLoading(false); }
    }
    void load();
    return () => { alive = false; };
  }, [id]);

  const rooms = useMemo(() => {
    if (!kit) return [];
    const names = new Map<string, string>();
    for (const fact of kit.facts) names.set(fact.room_id, fact.room_name);
    return Array.from(new Set(kit.puzzles.map(p => p.roomId))).map((roomId, index) => ({
      id: roomId, name: names.get(roomId) || "Room " + (index + 1),
    }));
  }, [kit]);

  function print(mode: Exclude<PrintMode, null>) {
    setPrintMode(mode);
    window.setTimeout(() => window.print(), 80);
  }

  const guestUrl = kit?.game.joinCode && typeof window !== "undefined"
    ? window.location.origin + "/play?code=" + encodeURIComponent(kit.game.joinCode) : "";
  const roomName = (roomId: string) => rooms.find(r => r.id === roomId)?.name || roomId;

  return <main className={styles.page} data-print-mode={printMode || ""}>
    <div className={styles.toolbar}>
      <Link href={"/host/" + encodeURIComponent(id)} className={styles.back}>Back to host studio</Link>
      <div className={styles.actions}>
        <button type="button" disabled={!kit || !guestUrl} onClick={() => print("guest")}>Print guest cards</button>
        <button type="button" disabled={!kit} onClick={() => print("host")}>Print private host key</button>
      </div>
    </div>
    {loading && <p role="status" className={styles.status}>Preparing your printable kit...</p>}
    {error && <div role="alert" className={styles.error}><p>{error}</p><Link href={"/host/" + encodeURIComponent(id)}>Return to host studio</Link></div>}
    {kit && <>
      <header className={styles.heading}>
        <p className={styles.kicker}>HOSTING MATERIALS</p>
        <h1>{kit.game.title}</h1>
        <p>Print the guest cards to invite players and mark each room. Keep the private host key with you. The two print buttons select different pages.</p>
        {kit.game.status !== "live" && <p className={styles.notice}>Publish the reviewed route before printing guest invitations. Your host key is ready now.</p>}
      </header>

      <section className={styles.guestSheet} aria-label="Guest invitations and room cards">
        <article className={styles.cover}>
          <p className={styles.kicker}>YOU ARE INVITED</p>
          <h2>A mystery is waiting at home.</h2>
          <p>Bring a phone. Follow the clues from room to room. No running, climbing, opening closed spaces, or moving heavy objects.</p>
          <div className={styles.code}><span>JOIN CODE</span><strong>{kit.game.joinCode || "Publish first"}</strong></div>
          {guestUrl && <p className={styles.url}>{guestUrl}</p>}
          <p className={styles.small}>Only share this guest code with your players. This card contains no host access link or private home photos.</p>
        </article>
        {rooms.map((room, index) => <article className={styles.roomCard} key={room.id}>
          <p className={styles.kicker}>HOUSELOCKED / ROOM {String(index + 1).padStart(2, "0")}</p>
          <h2>{room.name}</h2>
          <p>Open the hunt on your phone to see this room's clue. Look at what is already visible. Leave private and off-limits spaces untouched.</p>
          <span className={styles.roomMark}>ROOM {String(index + 1).padStart(2, "0")}</span>
        </article>)}
      </section>

      <section className={styles.hostSheet} aria-label="Private host answer key">
        <article className={styles.hostCover}>
          <p className={styles.kicker}>PRIVATE HOST KEY / DO NOT GIVE TO GUESTS</p>
          <h2>{kit.game.title}</h2>
          <p>{kit.puzzles.length} clues across {rooms.length} rooms. Check every referenced object in person before players arrive.</p>
          <ul>
            <li>Keep rooms bright and walkways clear; do not require running or climbing.</li>
            <li>Remove or replace any clue that moved since the photos were taken.</li>
            <li>Mark off-limits spaces, medicines, tools, sharp objects, outlets and valuables.</li>
            <li>Keep this answer key hidden. Use the host studio to skip an impossible clue.</li>
          </ul>
        </article>
        {kit.puzzles.map((puzzle, index) => <article className={styles.answerCard} key={puzzle.id}>
          <p className={styles.kicker}>CLUE {String(index + 1).padStart(2, "0")} / {roomName(puzzle.roomId)}</p>
          <h3>{puzzle.prompt}</h3>
          <p><strong>Answer:</strong> {puzzle.answer}</p>
          <p><strong>Hint 1:</strong> {puzzle.hints[0] || "Check the room carefully."}</p>
          <p><strong>Hint 2:</strong> {puzzle.hints[1] || "Ask the host for help."}</p>
          <p className={styles.small}><strong>Source facts:</strong> {puzzle.factIds.map(fid => kit.facts.find(f => f.id === fid)?.label || "Confirmed fact").join(", ") || "Final lock"}</p>
        </article>)}
      </section>
    </>}
  </main>;
}
