import { beforeEach, describe, expect, it, vi } from "vitest";
import { fileNameFor as benchName, parseBench, toFile as benchFile } from "@/app/_electricity/core/library";
import { emptyDoc } from "@/app/_electricity/core/doc";
import { FORMAT as CHEMISTRY } from "@/app/_chemistry/core/library";
import { kindOf, nerdyName } from "@/app/_labkit/nerdyFile";

const desk = vi.hoisted(() => ({ waiting: null as string | null, files: new Map<string, string>(), messages: 0, go: [] as string[] }));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: async (command: string, args?: { path: string | null }) => {
    if (command === "opened_file") return desk.waiting;
    if (command === "opened_done" && (args?.path === null || args?.path === desk.waiting)) desk.waiting = null;
  },
}));
vi.mock("@tauri-apps/plugin-fs", () => ({
  readTextFile: async (p: string) => {
    if (!desk.files.has(p)) throw new Error("no file");
    return desk.files.get(p);
  },
}));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ message: async () => void desk.messages++ }));

const EXAM = JSON.stringify({ version: 1, pages: [], blocks: [] });
const LAB = JSON.stringify({ format: CHEMISTRY, bench: {} });

describe("nerdy files", () => {
  it("tells what a file holds by its content", () => {
    expect(kindOf(EXAM)).toBe("exam");
    expect(kindOf(LAB)).toBe("chemistry");
    expect(kindOf(JSON.stringify(benchFile(emptyDoc())))).toBe("electricity");
    expect(kindOf(JSON.stringify({ v: 1, scene: "table", elements: [], display: {} }))).toBe("experiment");
    for (const text of ["", "{", "null", "3", "{}", "[]"]) expect(kindOf(text)).toBeNull();
    expect(parseBench(EXAM)).toBeNull();
  });

  it("gives files from before their new ending", () => {
    expect(nerdyName("Devoir 1.exam.json")).toBe("Devoir 1.nerdy");
    expect(nerdyName("Devoir.json")).toBe("Devoir.nerdy");
    expect(nerdyName("Dosage.chem.json")).toBe("Dosage.chem.nerdy");
    expect(nerdyName("Devoir 1.nerdy")).toBe("Devoir 1.nerdy");
    expect(benchName("RC")).toBe("RC.elec.nerdy");
  });
});

describe("a file double-clicked", () => {
  let mod: typeof import("../openedFile");
  const at = (path: string) => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {}, location: { href: `http://tauri.localhost${path}`, pathname: path, assign: (u: string) => void desk.go.push(new URL(u).pathname) } });
  };
  beforeEach(async () => {
    Object.assign(desk, { waiting: null, messages: 0, go: [] });
    desk.files = new Map([["C:\\a\\Devoir.nerdy", EXAM], ["C:\\a\\Dosage.chem.nerdy", LAB], ["C:\\a\\bad.nerdy", "{"]]);
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
    vi.stubGlobal("sessionStorage", store);
    vi.stubGlobal("localStorage", store);
    vi.resetModules();
    mod = await import("../openedFile");
  });

  it("is shown by its page, once", async () => {
    at("/exams");
    desk.waiting = "C:\\a\\Devoir.nerdy";
    const opener = vi.fn();
    mod.installOpenedFile();
    const { registerOpener } = await import("@/app/_labkit/openers");
    registerOpener("exam", opener);
    await vi.waitFor(() => expect(opener).toHaveBeenCalledWith({ path: "C:\\a\\Devoir.nerdy", name: "Devoir.nerdy", text: EXAM }));
    await mod.checkOpened();
    expect(opener).toHaveBeenCalledOnce();
    expect(desk.waiting).toBeNull();
  });

  it("waits while its page is starting", async () => {
    at("/exams/");
    desk.waiting = "C:\\a\\Devoir.nerdy";
    await mod.checkOpened();
    expect(desk.waiting).not.toBeNull();
    expect(desk.go).toEqual([]);
  });

  it("leads to its page once, never back again", async () => {
    at("/");
    desk.waiting = "C:\\a\\Dosage.chem.nerdy";
    await mod.checkOpened();
    expect(desk.go).toEqual(["/chemistry"]);
    expect(desk.waiting).not.toBeNull();
    await mod.checkOpened(); // (the start screen again: the Lab was closed by the licence)
    expect(desk.go).toEqual(["/chemistry"]);
    expect(desk.waiting).toBeNull();
  });

  it("stays when the page open may not be left", async () => {
    at("/exams");
    const { registerCloseGuard } = await import("../windowClosing");
    registerCloseGuard(async () => false);
    desk.waiting = "C:\\a\\Dosage.chem.nerdy";
    await mod.checkOpened();
    expect(desk.go).toEqual([]);
    expect(desk.waiting).toBeNull();
  });

  it("the file of the last start is not opened again after an update", async () => {
    at("/exams");
    mod.updateRestart(true);
    desk.waiting = "C:\\a\\Devoir.nerdy";
    mod.installOpenedFile();
    await vi.waitFor(() => expect(desk.waiting).toBeNull());
    expect(desk.go).toEqual([]);
  });

  it("says when a file is damaged or gone", async () => {
    at("/");
    for (const path of ["C:\\a\\bad.nerdy", "C:\\a\\gone.nerdy"]) {
      desk.waiting = path;
      await mod.checkOpened();
      expect(desk.waiting).toBeNull();
    }
    expect(desk.messages).toBe(2);
  });
});
