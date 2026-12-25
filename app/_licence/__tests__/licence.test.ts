import { describe, expect, it } from "vitest";
import { activationErrorOf, askServer, formatDay, graceLeft, isLabRoute, keyIdOf, liveUrl, modeOf, newNonce, noticeOf, type LicenceStatus } from "../licence";
import { LICENCE_STRINGS } from "../strings";

const status = (state: LicenceStatus["state"], daysLeft: number | null = null, offlineLeft: number | null = 25): LicenceStatus => ({
  state,
  machine: "3AMR-0EYW-4T8N-2VZC",
  name: "Test",
  issued: 20809,
  expires: 21174,
  daysLeft,
  graceDays: 14,
  key: "NERDY-x",
  checked: 20900,
  offlineLeft,
  offlineDays: 30,
  lost: null,
});

describe("licence modes", () => {
  it("is open on the dev server in a browser, whatever the status", () => {
    expect(modeOf(null, false)).toBe("open");
    expect(modeOf(status("expired", -40), false)).toBe("open");
  });
  it("a built app stays closed in a browser", () => {
    expect(modeOf(null, false, false)).toBe("locked");
    expect(modeOf(status("active", 100), false, false)).toBe("locked");
    // the desktop app itself is not concerned
    expect(modeOf(status("active", 100), true, false)).toBe("full");
  });
  it("waits for the status, then locks without a working key", () => {
    expect(modeOf(null, true)).toBe("checking");
    for (const s of ["none", "invalid", "other-machine"] as const) expect(modeOf(status(s), true)).toBe("locked");
  });
  it("works fully while active and in the grace days, read-only after", () => {
    expect(modeOf(status("active", 100), true)).toBe("full");
    expect(modeOf(status("grace", -3), true)).toBe("full");
    expect(modeOf(status("expired", -15), true)).toBe("read-only");
  });
  it("is read-only when not checked online for too long", () => {
    expect(modeOf(status("check-needed", 100, -1), true)).toBe("read-only");
  });
  it("is read-only while the computer's clock is set back, and says so", () => {
    expect(modeOf(status("clock", 100), true)).toBe("read-only");
    expect(noticeOf(status("clock", 100))).toBe("clock");
  });
});

describe("the checks' nonce", () => {
  it("is 32 hex digits, new each time", () => {
    const a = newNonce();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(newNonce()).not.toBe(a);
  });
});

describe("the floating notice", () => {
  it("reminds in the last 14 days, then says grace, then read-only", () => {
    expect(noticeOf(status("active", 100))).toBe(null);
    expect(noticeOf(status("active", 14))).toBe(null);
    expect(noticeOf(status("active", 13))).toBe("remind");
    expect(noticeOf(status("active", 0))).toBe("remind");
    expect(noticeOf(status("grace", -1))).toBe("grace");
    expect(noticeOf(status("expired", -15))).toBe("read-only");
    expect(noticeOf(status("none"))).toBe(null);
  });
  it("asks to connect in the last 7 days without a check, then says a check is needed", () => {
    expect(noticeOf(status("active", 100, 7))).toBe(null);
    expect(noticeOf(status("active", 100, 6))).toBe("check-soon");
    expect(noticeOf(status("check-needed", 100, -1))).toBe("check");
    // the end of the licence says more than a missing check
    expect(noticeOf(status("active", 5, 3))).toBe("remind");
    expect(noticeOf(status("expired", -15, -3))).toBe("read-only");
  });
  it("counts the grace days left", () => {
    expect(graceLeft(status("grace", -1))).toBe(13);
    expect(graceLeft(status("grace", -14))).toBe(0);
  });
});

describe("dates and routes", () => {
  it("writes the last day in each language", () => {
    // 21174 days after 1970-01-01 = 2027-12-22
    expect(formatDay(21174, "en")).toBe("22 December 2027");
    expect(formatDay(21174, "fr")).toBe("22 décembre 2027");
    expect(formatDay(21174, "ar")).toContain("2027");
  });
  it("closes the Labs, not the start screen, the hub or the editor", () => {
    for (const p of ["/lab", "/chemistry", "/chemistry/3d", "/electricity", "/biology", "/lessons", "/circuits"]) expect(isLabRoute(p)).toBe(true);
    for (const p of ["/", "/labs", "/exams", "/laboratory"]) expect(isLabRoute(p)).toBe(false);
  });
});

describe("the activation server", () => {
  const reply = (body: unknown) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;
  it("passes its answer on, and says offline when it cannot be reached", async () => {
    expect(await askServer({ key: "k", machine: "m" }, reply({ ok: true, proof: "p" }))).toEqual({ ok: true, proof: "p" });
    expect(await askServer({ key: "k", machine: "m" }, reply({ ok: false, error: "other-machine" }))).toEqual({ ok: false, error: "other-machine" });
    expect(await askServer({ key: "k", machine: "m" }, (async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch)).toBe("offline");
    expect(await askServer({ key: "k", machine: "m" }, reply("nonsense"))).toEqual({ ok: false, error: "server" });
  });
  it("asks through the desktop side when the page cannot reach it", async () => {
    const q = { key: "k", machine: "m" };
    const fails = (async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    const hangs = (() => new Promise(() => {})) as unknown as typeof fetch;
    const yes = { ok: true, proof: "desk" };
    expect(await askServer(q, fails, async () => yes)).toEqual(yes);
    expect(await askServer(q, hangs, async () => yes, 10)).toEqual(yes);
    // the page's answer is enough: the desktop side is not asked
    expect(await askServer(q, reply({ ok: true, proof: "p" }), async () => { throw new Error("not needed"); })).toEqual({ ok: true, proof: "p" });
    // a slow page still counts when the desktop side fails
    const slow = (() => new Promise((r) => setTimeout(() => r(new Response(JSON.stringify({ ok: true, proof: "p" }))), 40))) as unknown as typeof fetch;
    expect(await askServer(q, slow, async () => { throw new Error("no"); }, 5)).toEqual({ ok: true, proof: "p" });
    expect(await askServer(q, fails, async () => { throw new Error("no"); })).toBe("offline");
    expect(await askServer(q, fails, async () => "nonsense")).toEqual({ ok: false, error: "server" });
  });
  it("turns its refusals into the activation screen's messages", () => {
    expect(activationErrorOf("other-machine")).toBe("other-machine");
    expect(activationErrorOf("blocked")).toBe("blocked");
    expect(activationErrorOf("bad-request")).toBe("server");
  });
});

describe("words", () => {
  it("has every word in the three languages", () => {
    const keys = Object.keys(LICENCE_STRINGS.en);
    for (const lang of ["fr", "ar"] as const) {
      expect(Object.keys(LICENCE_STRINGS[lang])).toEqual(keys);
      for (const k of keys) expect(LICENCE_STRINGS[lang][k as keyof typeof LICENCE_STRINGS.en].trim()).not.toBe("");
    }
  });
});

describe("the live link", () => {
  // a key as scripts/licence/format.mjs writes it: version 2, id (8 bytes), issued, expires, name length, name, signature
  const keyText = (idHex: string, name = "أحمد") => {
    const nameBytes = new TextEncoder().encode(name);
    const bytes = new Uint8Array(14 + nameBytes.length + 64);
    bytes[0] = 2;
    bytes.set(idHex.match(/../g)!.map((h) => parseInt(h, 16)), 1);
    bytes[13] = nameBytes.length;
    bytes.set(nameBytes, 14);
    for (let i = 14 + nameBytes.length; i < bytes.length; i++) bytes[i] = (i * 37) & 255;
    const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return "NERDY-" + b64;
  };
  it("reads the key's id from the key text, like the server", () => {
    for (const id of ["0123456789abcdef", "ffffffffffffffff", "00000000000000a1"]) for (const name of ["A", "أحمد بن علي", "Mohamed Amine"]) expect(keyIdOf(keyText(id, name))).toBe(id);
    expect(keyIdOf("  " + keyText("0123456789abcdef").replace(/(.{20})/g, "$1\n") + " ")).toBe("0123456789abcdef");
  });
  it("finds no id in what is not a key", () => {
    // (a key always has a name: one without is too short for the server too)
    for (const k of ["", "NERDY-", "NERDY-x", "hello", keyText("0123456789abcdef", ""), keyText("0123456789abcdef").slice(0, 40), keyText("0123456789abcdef").replace("NERDY-", "OTHER-")]) expect(keyIdOf(k)).toBeNull();
  });
  it("talks to the activation server over ws / wss", () => {
    expect(liveUrl("0123456789abcdef")).toMatch(/^wss?:\/\/.+\/v1\/live\?id=0123456789abcdef$/);
    expect(liveUrl("0123456789abcdef").startsWith("ws")).toBe(true);
  });
});
