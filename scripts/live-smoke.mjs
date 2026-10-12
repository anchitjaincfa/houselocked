import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";

const origin = "https://houselocked.vercel.app";
let gameId = null;
let hostToken = null;
let cleanupError = null;

function endpoint(path) { return origin + path; }
function pathFor(suffix = "") { return "/api/games/" + encodeURIComponent(gameId) + suffix; }
function step(label) { console.log("✓ " + label); }

function syntheticPng() {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const pixels = Buffer.from([0, 255, 126, 0]);
  const crc32 = bytes => {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const name = Buffer.from(type);
    const size = Buffer.alloc(4); size.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
    return Buffer.concat([size, name, data, crc]);
  };
  return Buffer.concat([signature, chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
}

async function call(path, options = {}) {
  const headers = { Origin: origin, ...options.headers };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.host) headers["x-host-token"] = hostToken;
  if (options.cookie) headers.Cookie = options.cookie;
  const response = await fetch(endpoint(path), {
    method: options.method || "GET",
    headers,
    body: options.form || (options.body === undefined ? undefined : JSON.stringify(options.body)),
    redirect: "manual",
  });
  let data = null;
  if ((response.headers.get("content-type") || "").includes("application/json")) {
    try { data = await response.json(); } catch { /* represented as status mismatch */ }
  }
  const expected = options.expected || 200;
  const codes = Array.isArray(expected) ? expected : [expected];
  if (!codes.includes(response.status)) {
    const code = typeof data?.error === "object" ? data.error?.code : data?.error;
    throw new Error((options.label || path) + " returned HTTP " + response.status +
      " (expected " + codes.join("/") + ")" + (typeof code === "string" ? " [" + code + "]" : ""));
  }
  return { data, response };
}

const facts = [
  ["living", "Living room", "object", "mantel object", "clock", "the mantel"],
  ["living", "Living room", "count", "cushions", "4", "the sofa"],
  ["living", "Living room", "color", "rug", "red", "the middle of the room"],
  ["living", "Living room", "text", "poster", "moon", "the wall beside the door"],
  ["kitchen", "Kitchen", "object", "shelf object", "teapot", "the high open shelf"],
  ["kitchen", "Kitchen", "count", "mugs", "3", "the open mug rack"],
  ["kitchen", "Kitchen", "color", "towel", "blue", "the hook by the table"],
  ["kitchen", "Kitchen", "text", "calendar", "october", "the wall by the table"],
  ["study", "Study", "object", "desk object", "globe", "the desk corner"],
  ["study", "Study", "count", "framed prints", "2", "the wall above the desk"],
  ["study", "Study", "color", "lamp", "green", "the reading table"],
  ["study", "Study", "text", "book cover", "atlas", "the reading table"],
];

async function exercise() {
  const created = await call("/api/games", {
    method: "POST", body: { title: "Synthetic QA House", consent: true },
    expected: 201, label: "create synthetic game",
  });
  gameId = created.data?.gameId;
  hostToken = created.data?.hostToken;
  assert.match(gameId || "", /^[0-9a-f-]{36}$/);
  assert.ok(typeof hostToken === "string" && hostToken.length > 20);
  step("created synthetic game");

  await call(pathFor(), { expected: 403, label: "unauthorized host access" });
  const host = await call(pathFor(), { host: true, label: "host recovery" });
  assert.equal(host.data?.game?.id, gameId);
  step("host access controls");

  const form = new FormData();
  form.append("file", new Blob([syntheticPng()], { type: "image/png" }), "synthetic.png");
  const uploaded = await call(pathFor("/photos"), {
    method: "POST", host: true, form, expected: 201, label: "upload synthetic PNG",
  });
  assert.ok(uploaded.data?.photoId && uploaded.data?.exifStripped === true);
  step("synthetic PNG uploaded to private storage");

  let finalFactId = null;
  for (let i = 0; i < facts.length; i++) {
    const [roomId, roomName, kind, label, value, locator] = facts[i];
    const result = await call(pathFor("/facts"), {
      method: "POST", host: true, expected: 201, label: "add manual fact",
      body: { roomId, roomName, kind, label, value, locator,
        confirmed: i !== facts.length - 1, fixed: true,
        sensitive: false, offLimits: false, hazard: false },
    });
    if (i === facts.length - 1) finalFactId = result.data?.factId;
  }
  assert.ok(finalFactId);
  const confirmed = await call(pathFor("/facts/" + encodeURIComponent(finalFactId)), {
    method: "PATCH", host: true, body: { confirmed: true }, label: "confirm manual fact",
  });
  assert.equal(confirmed.data?.confirmed, true);
  step("manual fact creation and confirmation");

  const first = await call(pathFor("/compile"), {
    method: "POST", host: true, body: { target: 8, seed: 71 }, label: "compile first draft",
  });
  assert.ok(first.data?.compiledId);
  assert.equal(first.data?.puzzles?.length, 8);
  const firstId = first.data.compiledId;
  const recovered = await call(pathFor("/compile?compiledId=" + encodeURIComponent(firstId)), {
    host: true, label: "recover compiled draft",
  });
  assert.equal(recovered.data?.current, true);
  step("compiled draft recovered as current");

  await call(pathFor("/facts/" + encodeURIComponent(finalFactId)), {
    method: "PATCH", host: true,
    body: { locator: "the reading table beside the window", confirmed: true },
    label: "edit confirmed fact",
  });
  const stale = await call(pathFor("/compile?compiledId=" + encodeURIComponent(firstId)), {
    host: true, label: "detect stale compiled draft",
  });
  assert.equal(stale.data?.current, false);
  await call(pathFor("/publish"), {
    method: "POST", host: true, body: { compiledId: firstId },
    expected: 409, label: "reject stale publish",
  });
  const second = await call(pathFor("/compile"), {
    method: "POST", host: true, body: { target: 8, seed: 71 }, label: "recompile edited facts",
  });
  assert.ok(second.data?.compiledId);
  const fresh = await call(pathFor("/compile?compiledId=" + encodeURIComponent(second.data.compiledId)), {
    host: true, label: "recover fresh compiled draft",
  });
  assert.equal(fresh.data?.current, true);
  step("stale draft rejected, fresh draft recovered");

  const published = await call(pathFor("/publish"), {
    method: "POST", host: true, body: { compiledId: second.data.compiledId },
    label: "publish synthetic game",
  });
  const firstCode = published.data?.joinCode;
  assert.ok(/^[A-Z2-9]{8}$/.test(firstCode || ""));
  step("published synthetic game");

  const joined = await call("/api/join", {
    method: "POST", body: { code: firstCode, nickname: "QA Team" },
    label: "join synthetic game",
  });
  assert.equal(joined.data?.joined, true);
  const cookie = joined.response.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie?.startsWith("houselocked_guest="));
  const state = await call("/api/play/state", { cookie, label: "guest state" });
  assert.equal(state.data?.progress?.solved, 0);
  assert.ok(state.data?.puzzle?.id);
  assert.equal("answer" in state.data.puzzle, false);
  const sessions = await call(pathFor("/sessions"), { host: true, label: "host sessions" });
  const session = sessions.data?.sessions?.find(item => item.nickname === "QA Team");
  assert.match(session?.sessionId || "", /^[0-9a-f]{64}$/);
  step("guest state and host dashboard");

  const skipped = await call(pathFor("/sessions/" + session.sessionId + "/skip"), {
    method: "POST", host: true, label: "skip guest puzzle",
  });
  assert.equal(skipped.data?.skipped, true);
  const afterSkip = await call("/api/play/state", { cookie, label: "guest state after skip" });
  assert.equal(afterSkip.data?.progress?.solved, 1);
  assert.notEqual(afterSkip.data?.puzzle?.id, state.data.puzzle.id);
  step("host skip advances guest");

  const nextPuzzleId = afterSkip.data?.puzzle?.id;
  assert.ok(nextPuzzleId);
  for (let i = 0; i < 4; i++) {
    const wrong = await call("/api/play/answer", {
      method: "POST", cookie, body: { puzzleId: nextPuzzleId, answer: "__never_a_real_answer__" },
      label: "exercise wrong-answer attempts",
    });
    assert.equal(wrong.data?.correct, false);
  }
  const lockout = await call("/api/play/answer", {
    method: "POST", cookie, body: { puzzleId: nextPuzzleId, answer: "__never_a_real_answer__" },
    expected: 429, label: "wrong-answer lockout",
  });
  assert.equal(lockout.data?.cooldown, true);
  const unblocked = await call(pathFor("/sessions/" + session.sessionId + "/unblock"), {
    method: "POST", host: true, label: "unblock guest",
  });
  assert.equal(unblocked.data?.unblocked, true);
  const retry = await call("/api/play/answer", {
    method: "POST", cookie, body: { puzzleId: nextPuzzleId, answer: "__never_a_real_answer__" },
    label: "answer after unblock",
  });
  assert.equal(retry.data?.attemptsRemaining, 4);
  step("lockout and host unblock");

  const rotated = await call(pathFor("/rotate-code"), {
    method: "POST", host: true, label: "rotate join code",
  });
  assert.ok(/^[A-Z2-9]{8}$/.test(rotated.data?.joinCode || ""));
  assert.ok(rotated.data.joinCode !== firstCode);
  assert.ok(rotated.data.revokedSessions >= 1);
  await call("/api/play/state", { cookie, expected: 401, label: "old guest session revoked" });
  await call("/api/join", {
    method: "POST", body: { code: firstCode, nickname: "Old Code" },
    expected: 404, label: "old code revoked",
  });
  const rejoined = await call("/api/join", {
    method: "POST", body: { code: rotated.data.joinCode, nickname: "QA Team 2" },
    label: "new code works",
  });
  assert.equal(rejoined.data?.joined, true);
  step("rotation revokes old code and session");
}

try {
  await exercise();
} catch (error) {
  console.error("Smoke failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  if (gameId && hostToken) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const deleted = await call(pathFor(), {
          method: "DELETE", host: true, label: "delete synthetic game",
          expected: [200, 202],
        });
        assert.ok(deleted.data?.deleted || deleted.data?.deletionQueued);
        assert.ok((deleted.data?.photosPurged ?? 0) >= 1);
        const denied = await call(pathFor(), {
          host: true, expected: [403, 404], label: "deleted game inaccessible",
        });
        assert.ok(denied.response.status === 403 || denied.response.status === 404);
        step("synthetic game deleted and inaccessible");
        cleanupError = null;
        break;
      } catch (error) {
        cleanupError = error;
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }
  if (cleanupError) {
    console.error("Cleanup failed:", cleanupError instanceof Error ? cleanupError.message : String(cleanupError));
    process.exitCode = 1;
  }
}
