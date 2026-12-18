import { labFiles } from "@/app/_labkit/labFiles";
import { labStore } from "@/app/_labkit/files";
import { parseLesson, parseLessonText } from "./parse";
import type { Lesson } from "./types";

// Where the lessons come from, read when the section opens (no lesson is part of the code):
// - the app's own: public/lesson-files/, listed in its index.json (new ones there ship with the next build);
// - imported: any lesson file the user picks, kept in the section's own storage (desktop: %APPDATA%\com.examor.app\lessons\; browser:
//   the "examorLessons" database), so lessons can be added with no new version of the app. Importing a file with the id of one
//   imported before replaces it (how a lesson being written is tried again).

export const BUILT_IN = "/lesson-files/";

export interface Entry {
  lesson: Lesson;
  source: "app" | "imported";
}

const store = labStore("lessons", "examorLessons");
const files = labFiles<never>("Nerdy lesson");
const INDEX = "imported/index.json";
const fileOf = (id: string) => `imported/${id}.json`;

/** the shared world maps' indexes, each read once */
const worlds = new Map<string, Promise<NonNullable<NonNullable<Lesson["map"]>["tiles"]> | null>>();
/** a lesson that names a shared world map (`map.world`) gets that map's tiles, read from its own index.json, so the lesson file
 * never holds a copy that a new picture of the world would leave behind */
async function withWorld(lesson: Lesson): Promise<Lesson> {
  const name = lesson.map?.world;
  if (!lesson.map || !name || lesson.map.tiles) return lesson;
  const dir = `${BUILT_IN}maps/${name}/`;
  if (!worlds.has(name))
    worlds.set(
      name,
      fetch(dir + "index.json")
        .then((r) => (r.ok ? r.json() : null))
        .then((index) => (index ? { ...index, dir } : null))
        .catch(() => null),
    );
  const tiles = await worlds.get(name)!;
  return tiles ? { ...lesson, map: { ...lesson.map, tiles } } : lesson;
}

/** the paths written relative to the lesson's folder (narration, sounds, the map's pictures) made absolute (the app's lessons only;
 * imported ones need full links) */
function withBase(lesson: Lesson, base: string): Lesson {
  const abs = (u: string) => (/^([a-z][a-z0-9+.-]*:|\/)/i.test(u) ? u : base + u);
  const map = lesson.map && {
    ...lesson.map,
    ...(lesson.map.tiles && { tiles: { ...lesson.map.tiles, dir: abs(lesson.map.tiles.dir) } }),
    ...(lesson.map.haze && { haze: abs(lesson.map.haze) }),
  };
  return {
    ...lesson,
    map,
    scenes: lesson.scenes.map((s) =>
      s.type === "checkpoint"
        ? s
        : { ...s, ...(s.audio && { audio: abs(s.audio) }), ...(s.sounds && { sounds: s.sounds.map((x) => ({ ...x, src: abs(x.src) })) }) },
    ),
  };
}

/** the app's own lessons, and what is wrong with any that could not be read */
async function loadBuiltIn(): Promise<{ entries: Entry[]; errors: string[] }> {
  const errors: string[] = [];
  let names: string[] = [];
  try {
    const index = await (await fetch(BUILT_IN + "index.json")).json();
    names = Array.isArray(index?.lessons) ? index.lessons.filter((n: unknown): n is string => typeof n === "string") : [];
  } catch {
    return { entries: [], errors: ["lesson-files/index.json could not be read"] };
  }
  const read = await Promise.all(
    names.map(async (name) => {
      try {
        const r = await fetch(BUILT_IN + encodeURIComponent(name));
        if (!r.ok) throw new Error(String(r.status));
        return { name, parsed: parseLesson(await r.json()) };
      } catch (e) {
        return { name, parsed: { ok: false as const, errors: [`could not be read (${e instanceof Error ? e.message : "?"})`] } };
      }
    }),
  );
  const entries: Entry[] = [];
  for (const { name, parsed } of read) {
    if (parsed.ok) entries.push({ lesson: withBase(await withWorld(parsed.lesson), BUILT_IN), source: "app" });
    else errors.push(`${name}: ${parsed.errors[0]}`);
  }
  return { entries, errors };
}

async function importedIds(): Promise<string[]> {
  const ids = await store.readJson<unknown>(INDEX);
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
}

async function loadImported(): Promise<Entry[]> {
  const out: Entry[] = [];
  for (const id of await importedIds()) {
    const parsed = parseLesson(await store.readJson<unknown>(fileOf(id)));
    if (parsed.ok) out.push({ lesson: await withWorld(parsed.lesson), source: "imported" });
  }
  return out;
}

/** every lesson: the app's first, then the imported ones (one with the id of an app lesson is left out) */
export async function loadLibrary(): Promise<{ entries: Entry[]; errors: string[] }> {
  const [own, imported] = await Promise.all([loadBuiltIn(), loadImported().catch(() => [] as Entry[])]);
  const taken = new Set(own.entries.map((e) => e.lesson.id));
  return { entries: [...own.entries, ...imported.filter((e) => !taken.has(e.lesson.id))], errors: own.errors };
}

export type ImportResult = { ok: true; lesson: Lesson; replaced: boolean } | { ok: false; errors: string[] } | null;

/** asks for a lesson file and keeps it; null when the user cancelled */
export async function importLesson(appIds: ReadonlySet<string>): Promise<ImportResult> {
  const picked = await files.openLabFile();
  if (!picked) return null;
  const parsed = parseLessonText(picked.text);
  if (!parsed.ok) return parsed;
  const { lesson } = parsed;
  if (appIds.has(lesson.id)) return { ok: false, errors: [`"${lesson.id}" is the id of a lesson of the app: give this one another id`] };
  const ids = await importedIds();
  await store.writeJson(fileOf(lesson.id), lesson, { backup: false });
  if (!ids.includes(lesson.id)) await store.writeJson(INDEX, [...ids, lesson.id]);
  return { ok: true, lesson: await withWorld(lesson), replaced: ids.includes(lesson.id) };
}

export async function removeImported(id: string): Promise<void> {
  await store.writeJson(
    INDEX,
    (await importedIds()).filter((x) => x !== id),
  );
  await store.removeJson(fileOf(id));
}
