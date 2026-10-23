"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DEFAULT_STYLE, THEME_PACKS, type GameStyle } from "@/lib/game/theme";

type Fact = { id: string; roomId: string; roomName: string; kind: "object" | "count" | "color" | "text"; label: string; value: string; locator: string; fixed: boolean; sensitive: boolean; offLimits: boolean; hazard: boolean; confirmed: boolean; source?: string; photoId?: string | null };
type Photo = { id: string; status: string; created_at: string };
type GuestSession = { sessionId: string; nickname: string; solved: number; total: number; currentPuzzleId: string | null; createdAt: string };
type Game = { id: string; title: string; status: string; joinCode?: string | null; compiledId?: string | null };
type Puzzle = { id: string; roomId: string; templateId: string; prompt: string; hintsAvailable: number };
type HostPuzzle = Puzzle & { answer: string; hints: string[]; factIds: string[] };
type Report = { passed: boolean; errors: string[] };
type NewFact = Omit<Fact, "id" | "confirmed" | "source" | "photoId">;
const emptyFact: NewFact = { roomId: "", roomName: "", kind: "object", label: "", value: "", locator: "", fixed: true, sensitive: false, offLimits: false, hazard: false };
const MAX_PHOTOS = 15;

function normalizeFact(raw: Record<string, unknown>): Fact {
  return {
    id: String(raw.id), roomId: String(raw.roomId ?? raw.room_id ?? ""), roomName: String(raw.roomName ?? raw.room_name ?? ""),
    kind: (raw.kind as Fact["kind"]) || "object", label: String(raw.label ?? ""), value: String(raw.value ?? ""), locator: String(raw.locator ?? ""),
    fixed: Boolean(raw.fixed), sensitive: Boolean(raw.sensitive), offLimits: Boolean(raw.offLimits ?? raw.off_limits),
    hazard: Boolean(raw.hazard), confirmed: Boolean(raw.confirmed), source: String(raw.source ?? ""), photoId: (raw.photoId ?? raw.photo_id ?? null) as string | null,
  };
}
function errorText(data: { message?: string; error?: string | { message?: string } }, fallback: string) { return data.message || (typeof data.error === "string" ? data.error : data.error?.message) || fallback; }
function readSession(key: string) { try { return window.sessionStorage.getItem(key); } catch { return null; } }
function writeSession(key: string, value: string) { try { window.sessionStorage.setItem(key, value); } catch { /* Token remains in memory. */ } }
function removeSession(key: string) { try { window.sessionStorage.removeItem(key); } catch { /* Storage unavailable. */ } }
function slug(value: string) { const clean = value.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40); return clean || ("room-" + Array.from(value).map(char => char.codePointAt(0)?.toString(16) || "").join("").slice(0, 35)); }

export default function HostPage() {
  const { id } = useParams<{ id: string }>();
  const [token, setToken] = useState("");
  const [game, setGame] = useState<Game | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [newFact, setNewFact] = useState<NewFact>(emptyFact);
  const [target, setTarget] = useState<5 | 8 | 12>(5);
  const [style, setStyle] = useState<GameStyle>(DEFAULT_STYLE);
  const [puzzles, setPuzzles] = useState<HostPuzzle[]>([]);
  const [compiledId, setCompiledId] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const dirtyIds = useRef<Set<string>>(new Set());
  const [dirtyCount, setDirtyCount] = useState(0);
  const [showHostLink, setShowHostLink] = useState(false);
  const [sessions, setSessions] = useState<GuestSession[]>([]);
  const [sessionError, setSessionError] = useState("");
  const [checklist, setChecklist] = useState<boolean[]>([false, false, false, false]);

  const base = "/api/games/" + encodeURIComponent(id);
  const hostLink = typeof window === "undefined" || !token ? "" : window.location.origin + "/host/" + encodeURIComponent(id) + "#t=" + encodeURIComponent(token);
  const guestLink = typeof window === "undefined" || !game?.joinCode ? "" : window.location.origin + "/play?code=" + encodeURIComponent(game.joinCode);

  const request = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers); headers.set("x-host-token", token);
    const response = await fetch(base + path, { ...init, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const failure = new Error(errorText(data || {}, "The request failed. Please try again.")) as Error & { gateReport?: Report; status?: number }; failure.gateReport = data?.gateReport; failure.status = response.status; throw failure; }
    return data as T;
  }, [base, token]);

  const refresh = useCallback(async () => {
    if (!token) return;
    const result = await request<{ game: Game; photos: Photo[]; facts: Record<string, unknown>[] }>("");
    setGame(result.game); setPhotos(result.photos); setFacts(current => result.facts.map(raw => { const incoming = normalizeFact(raw); return dirtyIds.current.has(incoming.id) ? current.find(f => f.id === incoming.id) || incoming : incoming; }));
  }, [request, token]);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1)).get("t");
    const saved = readSession("houselocked:host:" + id);
    setGame(null); setPhotos([]); setFacts([]); setCompiledId(""); setPuzzles([]); setReport(null); setSessions([]); setSessionError(""); setReviewed(false); setShowHostLink(false); setNewFact(emptyFact); setError(""); setMessage(""); dirtyIds.current.clear(); setDirtyCount(0); setToken("");
    try { const savedChecks = JSON.parse(localStorage.getItem("houselocked:checklist:" + id) || "[]"); setChecklist(Array.isArray(savedChecks) ? [0,1,2,3].map(i => savedChecks[i] === true) : [false,false,false,false]); } catch { setChecklist([false,false,false,false]); }
    const key = fragment || saved;
    if (fragment) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (key) {
      writeSession("houselocked:host:" + id, key);
      setToken(key);
    } else setError("This host page needs its private host link. Open the link you saved when you created the hunt.");
    setReady(true);
  }, [id]);

  useEffect(() => {
    if (!token) return;
    refresh().then(async () => {
      setError(""); setMessage("");
      const savedCompile = readSession("houselocked:compile:" + id);
      if (savedCompile) {
        try {
          const result = await request<{ compiledId: string; hostPuzzles: HostPuzzle[]; current: boolean; style?: GameStyle }>("/compile?compiledId=" + encodeURIComponent(savedCompile));
          if (!result.current) { removeSession("houselocked:compile:" + id); setMessage("House facts changed since this route was assembled. Assemble and review it again."); }
          else { setCompiledId(result.compiledId); setPuzzles(result.hostPuzzles); setReport({ passed: true, errors: [] }); if (result.style) setStyle(result.style); }
        } catch { removeSession("houselocked:compile:" + id); }
      }
    }).catch(cause => { if ([401, 403, 404].includes(cause?.status)) { removeSession("houselocked:host:" + id); setToken(""); } setError(cause instanceof Error ? cause.message : "Host session unavailable."); });
  }, [token, refresh, request, id]);

  const refreshSessions = useCallback(async () => {
    if (!token) return;
    try {
      const result = await request<{ sessions: GuestSession[] }>("/sessions");
      setSessions(result.sessions); setSessionError("");
    } catch (cause) { setSessionError(cause instanceof Error ? cause.message : "Could not load guest progress."); }
  }, [request, token]);

  useEffect(() => { if (game?.status === "live") void refreshSessions(); }, [game?.status, refreshSessions]);

  const confirmed = useMemo(() => facts.filter(f => f.confirmed && !f.sensitive && !f.offLimits && !f.hazard), [facts]);
  const roomCount = new Set(confirmed.map(f => f.roomId)).size;

  function toggleCheck(index: number) { setChecklist(current => { const next = [...current]; next[index] = !next[index]; try { localStorage.setItem("houselocked:checklist:" + id, JSON.stringify(next)); } catch { /* Checklist remains usable for this visit. */ } return next; }); }

  function invalidateCompile() { removeSession("houselocked:compile:" + id); setCompiledId(""); setPuzzles([]); setReviewed(false); setReport(null); }
  function changeStyle(patch: Partial<GameStyle>) { setStyle(current => ({...current,...patch})); invalidateCompile(); }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length + photos.length > MAX_PHOTOS) { setError("A hunt can contain at most 15 photos. Choose fewer images."); return; }
    setError(""); setMessage(""); setBusy("upload");
    let uploaded = 0, analyzed = 0, failed = 0; const skipped: string[] = [];
    try {
      for (const file of selected) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4_000_000) {
          skipped.push(file.name); continue;
        }
        const form = new FormData(); form.set("file", file);
        try {
          const result = await request<{ photoId: string }>("/photos", { method: "POST", body: form });
          uploaded++; invalidateCompile();
          setMessage("Uploaded " + uploaded + " of " + selected.length + ". Checking room details...");
          try { await request("/photos/" + encodeURIComponent(result.photoId) + "/analyze", { method: "POST" }); analyzed++; }
          catch { failed++; }
          await refresh();
        } catch { failed++; }
      }
      setMessage(uploaded + " photo" + (uploaded === 1 ? "" : "s") + " uploaded; " + analyzed + " analyzed." + (failed ? " " + failed + " upload or analysis step" + (failed === 1 ? "" : "s") + " failed. You can add facts by hand." : "") + (skipped.length ? " Skipped " + skipped.join(", ") + " (use JPEG, PNG, or WebP under 4 MB)." : ""));
    } finally { setBusy(""); }
  }

  async function deletePhoto(photoId: string) {
    setBusy(photoId); setError("");
    try {
      await request("/photos/" + encodeURIComponent(photoId), { method: "DELETE" });
      invalidateCompile(); await refresh();
      setMessage("Photo and its suggested facts removed.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not remove the photo."); }
    finally { setBusy(""); }
  }

  async function deleteFact(factId: string) {
    setBusy(factId); setError("");
    try {
      await request("/facts/" + encodeURIComponent(factId), { method: "DELETE" });
      dirtyIds.current.delete(factId); setDirtyCount(dirtyIds.current.size);
      invalidateCompile(); await refresh();
      setMessage("Fact removed from the hunt.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not remove the fact."); }
    finally { setBusy(""); }
  }

  async function saveFact(fact: Fact, confirm: boolean) {
    setBusy(fact.id); setError(""); setMessage("");
    try {
      const result = await request<{ confirmed: boolean }>("/facts/" + encodeURIComponent(fact.id), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: fact.roomId, roomName: fact.roomName, kind: fact.kind, label: fact.label, value: fact.value, locator: fact.locator,
          fixed: fact.fixed, sensitive: fact.sensitive, offLimits: fact.offLimits, hazard: fact.hazard, confirmed: confirm }),
      });
      dirtyIds.current.delete(fact.id); setDirtyCount(dirtyIds.current.size);
      invalidateCompile();
      await refresh();
      setMessage(result.confirmed ? "Fact confirmed for the puzzle route." : "Fact saved without confirmation.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the fact."); }
    finally { setBusy(""); }
  }

  async function addFact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("new"); setError("");
    try {
      await request("/facts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        ...newFact, roomId: newFact.roomId || slug(newFact.roomName), confirmed: false,
      }) });
      setNewFact(emptyFact); invalidateCompile(); await refresh();
      setMessage("Fact added. Review and confirm it below.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add the fact."); }
    finally { setBusy(""); }
  }

  async function compile() {
    if (dirtyIds.current.size) { setError("Save your fact changes before assembling a route."); return; }
    setBusy("compile"); setError(""); setMessage(""); setReviewed(false); setReport(null);
    try {
      const result = await request<{ compiledId: string; gateReport: Report; hostPuzzles: HostPuzzle[] }>("/compile", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ target, ...style }),
      });
      writeSession("houselocked:compile:" + id, result.compiledId);
      setCompiledId(result.compiledId); setPuzzles(result.hostPuzzles); setReport(result.gateReport);
      setMessage("Route assembled. Read every clue before publishing.");
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : "Could not assemble the route.";
      setError(text);
      const gateReport = (cause as Error & { gateReport?: Report }).gateReport;
      if (gateReport) setReport(gateReport);
    } finally { setBusy(""); }
  }

  async function publish() {
    if (!compiledId || !reviewed || dirtyIds.current.size || !report?.passed) return;
    setBusy("publish"); setError("");
    try {
      const result = await request<{ joinCode: string }>("/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ compiledId }) });
      setGame(previous => previous ? { ...previous, status: "live", joinCode: result.joinCode } : previous);
      setMessage("Your hunt is live. Share only the guest link or join code.");
      refresh().catch(() => setMessage("Your hunt is live. Reload to refresh the host dashboard."));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not publish the hunt. Compile again if facts changed."); }
    finally { setBusy(""); }
  }

  async function skipGuest(sessionId: string, nickname: string) {
    if (!window.confirm("Skip the current puzzle for " + nickname + "? This advances their route.")) return;
    setBusy("skip:" + sessionId); setError("");
    try {
      const result = await request<{ skipped: boolean; finished: boolean }>("/sessions/" + encodeURIComponent(sessionId) + "/skip", { method: "POST" });
      await refreshSessions();
      setMessage(!result.skipped ? nickname + " had already finished or advanced. Refresh their progress." : result.finished ? nickname + " has completed the route." : nickname + " moved to the next puzzle.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not skip the puzzle."); }
    finally { setBusy(""); }
  }

  async function unblockGuest(sessionId: string, nickname: string) {
    setBusy("unblock:" + sessionId); setError("");
    try {
      const result = await request<{ unblocked: boolean }>("/sessions/" + encodeURIComponent(sessionId) + "/unblock", { method: "POST" });
      await refreshSessions(); setMessage(result.unblocked ? nickname + " can try the current answer again." : nickname + " was not unblocked. Refresh their progress.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not unblock the guest."); }
    finally { setBusy(""); }
  }

  async function deleteHunt() {
    if (!window.confirm("Permanently delete this hunt, its uploaded photos, facts, clues, and guest sessions? This cannot be undone.")) return;
    setBusy("delete"); setError("");
    try {
      await request("", { method: "DELETE" });
      try {
        removeSession("houselocked:host:" + id);
        removeSession("houselocked:compile:" + id);
        localStorage.removeItem("houselocked:checklist:" + id);
      } catch { /* The server has already deleted the hunt. */ }
      window.location.assign("/create");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete the hunt."); setBusy(""); }
  }

  async function rotateCode() {
    if (!window.confirm("Create a new join code? The old code will stop working and all current guest sessions will be revoked. Guests must join again and lose their progress.")) return;
    setBusy("rotate"); setError("");
    try {
      const result = await request<{ joinCode: string; revokedSessions: number }>("/rotate-code", { method: "POST" });
      setGame(previous => previous ? { ...previous, joinCode: result.joinCode } : previous);
      setSessions([]);
      setMessage("New join code created. " + result.revokedSessions + " guest session" + (result.revokedSessions === 1 ? "" : "s") + " revoked. Share the new link.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not rotate the join code."); }
    finally { setBusy(""); }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setMessage(label + " copied."); }
    catch { setError("Clipboard access failed. Select and copy the link shown below."); }
  }

  function updateFact(id: string, patch: Partial<Fact>) {
    if (busy) return;
    dirtyIds.current.add(id); setDirtyCount(dirtyIds.current.size);
    setFacts(current => current.map(f => f.id === id ? { ...f, ...patch, confirmed: false } : f));
    invalidateCompile(); setReport(null);
  }

  return <>
    <section className="page-hero"><p className="section-kicker">HOST CONTROL ROOM</p><h1>{game?.title || "Behind the locked door"}</h1><p>Build the route from real rooms. Check every detail before guests enter.</p></section>
    <main className="page-content host-page">
      {error && <div className="callout host-error" role="alert">{error}</div>}
      {message && <div className="callout" role="status">{message}</div>}
      {!ready && <p>Opening your host room...</p>}
      {ready && !token && <div className="panel"><h2>Private link required</h2><p>Your host token is stored in the private link created with the hunt. Open that link to continue.</p><Link href="/create" className="button button-outline">Start a new hunt</Link></div>}
      {token && !game && <div className="panel"><h2>Opening your hunt</h2><p>If this takes too long, check the private link and try reloading.</p></div>}
      {game && <>
        <div className="host-summary panel">
          <div><span className={"status-pill" + (game.status === "live" ? " ready" : "")}>{game.status === "live" ? "Live hunt" : "Draft hunt"}</span><h2>Your private host link</h2><p>Save this link somewhere private. It restores host access on another device. Anyone with it can edit the hunt.</p><code className="host-link">{showHostLink ? hostLink : "Private link hidden"}</code><button className="host-remove" onClick={() => setShowHostLink(value => !value)}>{showHostLink ? "Hide link" : "Show link"}</button></div>
          <button className="button button-outline" onClick={() => copy(hostLink, "Host link")}>Copy host link</button>
        </div>
        <div className="host-delete"><div><strong>Remove this hunt and its private photos</strong><p>Permanently deletes the hunt, uploaded images, facts, clues, and guest progress.</p></div><button className="button button-outline" disabled={Boolean(busy)} onClick={deleteHunt}>{busy === "delete" ? "Deleting..." : "Delete hunt"}</button></div>
        {game.status !== "live" && <><div className="host-steps"><span>1 Photos</span><span>2 Confirm facts</span><span>3 Review route</span><span>4 Share</span></div>
        <section className="panel host-section" aria-labelledby="photos-heading">
          <span className="section-kicker">STEP 1</span><h2 id="photos-heading">Map the rooms</h2>
          <p>Upload 10-15 photos of spaces guests may enter. Avoid faces, addresses, screens, family photos, and private rooms. Images are processed privately for suggestions; guests see only approved clues. Location metadata is removed during upload.</p>
          <label className="button button-primary host-upload">Choose photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={Boolean(busy) || dirtyCount > 0 || photos.length >= MAX_PHOTOS} onChange={event => { void upload(event.target.files); event.target.value = ""; }} /></label>
          <p className="muted-small">{photos.length} of {MAX_PHOTOS} photos uploaded. JPEG, PNG, or WebP, up to 4 MB each. {busy === "upload" ? "Uploading and analyzing..." : "You can also enter facts manually."}</p>
          {photos.length > 0 && <div className="host-photo-list">{photos.map((photo, index) => <div className="host-photo" key={photo.id}><span>Photo {index + 1}: {photo.status}</span><button type="button" disabled={Boolean(busy) || dirtyCount > 0} onClick={() => deletePhoto(photo.id)} aria-label={"Remove photo " + (index + 1) + " and its suggestions"}>Remove</button></div>)}</div>}
        </section>
        <section className="panel host-section" aria-labelledby="facts-heading">
          <span className="section-kicker">STEP 2</span><h2 id="facts-heading">Check what is real</h2>
          <p>AI suggestions need your confirmation. Correct room names, answers, and precise locators. Mark anything private, off limits, or unsafe; it cannot become a clue.</p>
          <div className="chip-row"><span className="chip">{facts.length} facts</span><span className="chip">{confirmed.length} confirmed safe</span><span className="chip">{roomCount} playable rooms</span></div>
          {facts.length === 0 && <p className="callout">Upload photos to get suggestions, or add your own room facts below.</p>}
          {dirtyCount > 0 && <div className="callout host-error" role="status">{dirtyCount} fact {dirtyCount === 1 ? "has" : "have"} unsaved changes. Save each one before assembling a route.</div>}
          <div className="host-facts">{facts.map(fact => <article className="host-fact" key={fact.id}>
            <div className="host-fact-title"><strong>{fact.roomName || "Unnamed room"} / {fact.label || "Untitled fact"}</strong><span className={"status-pill" + (fact.confirmed ? " ready" : "")}>{fact.confirmed ? "Confirmed" : fact.source === "vision" ? "AI suggestion" : "Needs review"}</span></div>
            <div className="host-fields">
              <label>Room name<input className="text-input" value={fact.roomName} maxLength={60} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { roomName: e.target.value, roomId: slug(e.target.value) })} /></label>
              <label>Fact type<select className="text-input" value={fact.kind} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { kind: e.target.value as Fact["kind"] })}><option value="object">Object</option><option value="count">Count</option><option value="color">Color</option><option value="text">Visible word</option></select></label>
              <label>Object or detail<input className="text-input" value={fact.label} maxLength={60} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { label: e.target.value })} /></label>
              <label>Answer value<input className="text-input" value={fact.value} maxLength={80} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { value: e.target.value })} /></label>
              <label className="host-wide">Where guests can find it<input className="text-input" value={fact.locator} maxLength={120} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { locator: e.target.value })} /></label>
            </div>
            <div className="host-checks">
              <label><input type="checkbox" checked={fact.fixed} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { fixed: e.target.checked })} /> Fixed in place</label>
              <label><input type="checkbox" checked={fact.sensitive} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { sensitive: e.target.checked })} /> Private</label>
              <label><input type="checkbox" checked={fact.offLimits} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { offLimits: e.target.checked })} /> Off limits</label>
              <label><input type="checkbox" checked={fact.hazard} disabled={Boolean(busy)} onChange={e => updateFact(fact.id, { hazard: e.target.checked })} /> Unsafe</label>
            </div>
            <div className="host-actions"><button className="button button-outline" disabled={Boolean(busy)} onClick={() => saveFact(fact, false)}>Save changes</button><button className="button button-primary" disabled={Boolean(busy) || fact.sensitive || fact.offLimits || fact.hazard || !fact.roomName.trim() || !fact.label.trim() || !fact.value.trim() || !fact.locator.trim()} onClick={() => saveFact(fact, true)}>{busy === fact.id ? "Saving..." : "Confirm safe fact"}</button><button className="host-remove" disabled={Boolean(busy) || dirtyCount > 0} onClick={() => deleteFact(fact.id)}>Remove fact</button></div>
          </article>)}</div>
          <form className="host-add" onSubmit={addFact}><h3>Add a fact yourself</h3><div className="host-fields">
            <label>Room name<input required className="text-input" value={newFact.roomName} maxLength={60} onChange={e => setNewFact({ ...newFact, roomName: e.target.value, roomId: slug(e.target.value) })} /></label>
            <label>Fact type<select className="text-input" value={newFact.kind} onChange={e => setNewFact({ ...newFact, kind: e.target.value as Fact["kind"] })}><option value="object">Object</option><option value="count">Count</option><option value="color">Color</option><option value="text">Visible word</option></select></label>
            <label>Object or detail<input required className="text-input" value={newFact.label} maxLength={60} onChange={e => setNewFact({ ...newFact, label: e.target.value })} /></label>
            <label>Answer value<input required className="text-input" value={newFact.value} maxLength={80} onChange={e => setNewFact({ ...newFact, value: e.target.value })} /></label>
            <label className="host-wide">Where guests can find it<input required className="text-input" value={newFact.locator} maxLength={120} onChange={e => setNewFact({ ...newFact, locator: e.target.value })} /></label>
          </div><button className="button button-outline" type="submit" disabled={Boolean(busy) || dirtyCount > 0}>{busy === "new" ? "Adding..." : "Add fact"}</button></form>
        </section>
        <section className="panel host-section" aria-labelledby="route-heading"><span className="section-kicker">STEP 3</span><h2 id="route-heading">Review the trail</h2>
          <p>Choose a route length, then check each prompt from a guest's point of view. A route needs at least two rooms, three kinds of safe facts, and enough confirmed facts.</p>
          <div className="host-style-grid">
            <label>Story theme<select className="text-input" value={style.themeId} onChange={e => changeStyle({ themeId: e.target.value as GameStyle["themeId"] })}><option value="halloween">Haunted house</option><option value="birthday">Birthday surprise</option><option value="winter">Winter wonder</option></select></label>
            <label>Puzzle level<select className="text-input" value={style.agePreset} onChange={e => changeStyle({ agePreset: e.target.value as GameStyle["agePreset"] })}><option value="family">Family, simpler clues</option><option value="teen">Teen, mixed clues</option><option value="adult">Adult, all clue types</option></select></label>
            {style.themeId === "halloween" && <label>Fright level<select className="text-input" value={style.intensity} onChange={e => changeStyle({ intensity: e.target.value as GameStyle["intensity"] })}><option value="gentle">Gentle</option><option value="classic">Classic mystery</option><option value="eerie">Eerie</option></select></label>}
          </div><p className="muted-small">{THEME_PACKS[style.themeId].description} The level changes puzzle operations; all clues still use confirmed facts and the same safety rules.</p>
          <div className="host-actions"><label htmlFor="target">Number of puzzles</label><select id="target" className="text-input host-target" value={target} onChange={e => { setTarget(Number(e.target.value) as 5 | 8 | 12); invalidateCompile(); setReport(null); }}><option value={5}>5 puzzles</option><option value={8}>8 puzzles</option><option value={12}>12 puzzles</option></select><button className="button button-primary" disabled={Boolean(busy) || dirtyCount > 0} onClick={compile}>{busy === "compile" ? "Assembling..." : "Assemble route"}</button></div>
          {report && !report.passed && <div className="callout host-error"><strong>Before this route is ready:</strong><ul>{report.errors.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
          {puzzles.length > 0 && <><ol className="host-puzzles">{puzzles.map(p => <li key={p.id}><strong>{facts.find(f => f.roomId === p.roomId)?.roomName || p.roomId}</strong><p>{p.prompt}</p><details><summary>Show expected answer and hints</summary><p><strong>Answer:</strong> {p.answer}</p><p><strong>Source facts:</strong> {p.factIds.map(fid => facts.find(f => f.id === fid)?.label || fid).join(", ")}</p><ul>{p.hints.map((hint, index) => <li key={index}>{hint}</li>)}</ul></details></li>)}</ol><label className="host-review"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> I checked every clue and its room route.</label></>}
        </section>
        </>}
        <section className="panel host-section" aria-labelledby="share-heading"><span className="section-kicker">STEP 4</span><h2 id="share-heading">Open the doors</h2>
          {game.status === "live" && game.joinCode ? <><div className="callout"><strong>Join code: {game.joinCode}</strong><br />Give guests the code or the link below.</div><code className="host-link">{guestLink}</code><div className="host-actions"><button className="button button-primary" onClick={() => copy(guestLink, "Guest link")}>Copy guest link</button><button className="button button-outline" disabled={Boolean(busy)} onClick={rotateCode}>{busy === "rotate" ? "Changing code..." : "Replace join code"}</button></div><p className="muted-small">Replacing the code revokes every current guest session and clears guest progress.</p></> : <><p>Publishing makes your approved route available to guests. Keep the private host link to yourself.</p><button className="button button-primary" disabled={!compiledId || !reviewed || !report?.passed || dirtyCount > 0 || Boolean(busy)} onClick={publish}>{busy === "publish" ? "Publishing..." : "Publish guest route"}</button>{!compiledId && <p className="muted-small">Assemble and review a route first.</p>}</>}
        </section>
        {game.status === "live" && <section className="panel host-section" aria-labelledby="sessions-heading"><span className="section-kicker">DURING THE HUNT</span><h2 id="sessions-heading">Guest progress</h2><p>Refresh to see where guests are. Skip a puzzle only when its real-world clue is unavailable. Unblock lets a guest retry after too many wrong answers.</p><button className="button button-outline" disabled={Boolean(busy)} onClick={refreshSessions}>Refresh guest progress</button>{sessionError && <p className="form-error" role="alert">{sessionError}</p>}{sessions.length === 0 ? <p className="muted-small">No active guest sessions yet.</p> : <div className="host-sessions">{sessions.map(session => <article className="host-session" key={session.sessionId}><div><strong>{session.nickname}</strong><p>{session.solved} of {session.total} puzzles solved{session.currentPuzzleId ? " · Current: " + session.currentPuzzleId : " · Finished"}</p></div><div className="host-actions"><button className="button button-outline" disabled={Boolean(busy) || !session.currentPuzzleId} onClick={() => unblockGuest(session.sessionId, session.nickname)}>Unblock retry</button><button className="button button-outline" disabled={Boolean(busy) || !session.currentPuzzleId} onClick={() => skipGuest(session.sessionId, session.nickname)}>Skip puzzle</button></div></article>)}</div>}</section>}
        <section className="panel host-section" aria-labelledby="dayof-heading"><span className="section-kicker">DAY-OF CHECK</span><h2 id="dayof-heading">Walk the house first</h2><p>Use this list before guests arrive. Checks are saved on this device.</p><div className="host-checklist">
          <label><input type="checkbox" checked={checklist[0]} onChange={() => toggleCheck(0)} /> Every clue and answer still matches the real object and its locator.</label>
          <label><input type="checkbox" checked={checklist[1]} onChange={() => toggleCheck(1)} /> The route avoids private, closed, and unsafe spaces.</label>
          <label><input type="checkbox" checked={checklist[2]} onChange={() => toggleCheck(2)} /> The guest join link and first puzzle work on a phone.</label>
          <label><input type="checkbox" checked={checklist[3]} onChange={() => toggleCheck(3)} /> Guests know the safety rules below and how to reach the host.</label>
        </div><div className="callout host-safety"><strong>Tell every guest:</strong> Use visible clues only. Do not climb, open closed doors, cabinets, or drawers, move furniture, or handle electrical items. If a clue seems to require any of that, stop and ask the host.</div></section>
      </>}
    </main>
    <style jsx>{`
      .host-page{max-width:1260px;margin:auto}.host-page>.callout{margin-bottom:22px}.host-error{background:#f5dfd9;color:#852e23}.host-summary{display:flex;justify-content:space-between;align-items:center;gap:25px;margin-bottom:24px}.host-summary>div{min-width:0}.host-delete{display:flex;align-items:center;justify-content:space-between;gap:20px;border:1px solid #d6ccbc;padding:18px 24px;background:#f7ebe4}.host-delete strong{font-size:14px}.host-delete p{font-size:12px;color:#6f6c67;margin:4px 0 0}.host-delete .button{border-color:#9a3627;color:#9a3627}.host-delete .button:hover{background:#9a3627;color:white}.host-link{display:block;overflow-wrap:anywhere;background:#eee4d7;padding:13px;margin:12px 0 0;font-size:12px;line-height:1.6}.host-steps{display:flex;justify-content:space-between;gap:10px;margin:18px 0 28px;font-size:11px;text-transform:uppercase;font-weight:700;letter-spacing:.1em;color:#774e3e}.host-steps span{border-top:3px solid #ab472d;flex:1;padding-top:10px}.host-section{margin:25px 0}.host-section h2{margin-bottom:11px}.host-upload{position:relative;overflow:hidden;width:auto!important}.host-upload input{position:absolute;inset:0;opacity:0;cursor:pointer}.host-photo-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:15px}.host-photo{display:flex;align-items:center;gap:12px;border:1px solid #c7bbaa;padding:7px 10px;font-size:11px}.host-photo button,.host-remove{border:0;background:transparent;color:#9a3627;text-decoration:underline;font-size:12px;font-weight:700;padding:5px}.host-facts{display:grid;gap:15px;margin-top:25px}.host-fact{border:1px solid #d6ccbc;background:#fffaf1;padding:23px}.host-fact-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px}.host-fact-title .status-pill{margin:0}.host-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}.host-fields label{font-size:12px;font-weight:700;color:#5b4b42}.host-fields .text-input{display:block;margin-top:7px}.host-wide{grid-column:1/-1}.host-checks,.host-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:18px}.host-checks label,.host-review{font-size:13px;display:inline-flex;align-items:center;gap:7px}.host-add{margin-top:30px;border-top:1px solid #d6ccbc;padding-top:25px}.host-add h3{margin-bottom:15px}.host-target{width:160px!important}.host-style-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}.host-style-grid label{font-size:12px;font-weight:700;color:#5b4b42}.host-style-grid select{display:block;margin-top:7px}.host-puzzles{padding-left:30px;margin:25px 0}.host-puzzles li{padding:16px;border-bottom:1px solid #d6ccbc}.host-puzzles li p{margin:8px 0}.host-puzzles small{color:#6f6c67}.host-review{margin:10px 0 15px;font-weight:700}.host-section ul{margin-bottom:0}.host-sessions{margin-top:22px}.host-session{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:15px 0;border-bottom:1px solid #d6ccbc}.host-session p{margin:5px 0 0}.host-session .host-actions{margin-top:0}.host-checklist{display:grid;gap:14px;margin:20px 0}.host-checklist label{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5}.host-checklist input{margin-top:4px}.host-safety{margin-top:20px}@media(max-width:700px){.host-style-grid{grid-template-columns:1fr}.host-summary{display:block}.host-delete{display:block}.host-delete .button{margin-top:14px}.host-summary .button{margin-top:17px}.host-steps{flex-wrap:wrap}.host-steps span{flex:1 0 40%}.host-fields{grid-template-columns:1fr}.host-wide{grid-column:auto}.host-fact-title{align-items:start;flex-direction:column}.host-actions .button{width:100%}.host-session{display:block}.host-session .host-actions{margin-top:12px}}
    `}</style>
  </>;
}



