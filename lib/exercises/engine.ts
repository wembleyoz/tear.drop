// The exercises' rules: which panes are lit, what to propose next, and how a session runs. Pure: the
// time and the ids always come in as arguments. Nothing here is stored as progress. It is worked out
// from the list of entries every time, so taking an entry away takes its light away too.

export type LevelId = "krotki" | "sredni" | "dlugi";
export type Feel = "trudno" | "wracala" | "spokojna";

export type Step = { share: number; text: string };
export type Exercise = {
  id: string;
  stage: string;
  name: string;
  why: string;
  question: string;
  steps: Step[];
  /** A text to read during the exercise, and what it is. */
  reading?: { text: string; note: string };
};
export type Path = {
  id: string;
  levels: { id: LevelId; minutes: number }[];
  stages: { id: string; name: string; lead: string }[];
  exercises: Exercise[];
};

export type Entry = {
  id: string;
  path: string;
  exercise: string;
  level: LevelId;
  feel: Feel;
  seconds: number;
  note: string;
  /** When the exercise ended, in ms. */
  endedAt: number;
};

export type Choice = { exercise: string; level: LevelId };

/** How far a pane is lit. The person only ever sees it as light, never as a number. */
export type Light = "dark" | "dim" | "lit";

export const NOTE_LIMIT = 10_000;

export const FEELS: { id: Feel; label: string; points: number; then: "repeat" | "onward" | "deepen" }[] = [
  { id: "trudno", label: "Trudno było wracać", points: 1, then: "repeat" },
  { id: "wracala", label: "Uciekała i wracała", points: 2, then: "onward" },
  { id: "spokojna", label: "Była spokojna", points: 2, then: "deepen" },
];

const FULL = 2;

/** Throws when the path contradicts itself. Run by the tests and when the page's module loads. */
export function checkPath(path: Path): Path {
  const fail = (what: string): never => {
    throw new Error(`Path ${path.id}: ${what}`);
  };
  const unique = (ids: string[], what: string) => new Set(ids).size === ids.length || fail(`repeated ${what} id`);
  unique(path.stages.map((s) => s.id), "stage");
  unique(path.exercises.map((e) => e.id), "exercise");
  unique(path.levels.map((l) => l.id), "level");
  if (!path.levels.length || !path.exercises.length) fail("empty");
  for (const e of path.exercises) {
    if (!path.stages.some((s) => s.id === e.stage)) fail(`${e.id} is in an unknown stage`);
    const sum = e.steps.reduce((all, s) => all + s.share, 0);
    if (Math.abs(sum - 1) > 1e-9 || e.steps.some((s) => s.share <= 0)) fail(`the steps of ${e.id} do not add up to 1`);
  }
  return path;
}

export const exerciseOf = (path: Path, id: string) => path.exercises.find((e) => e.id === id);
export const minutesOf = (path: Path, level: LevelId) => path.levels.find((l) => l.id === level)?.minutes ?? 0;

const known = (path: Path, choice: { exercise: string; level: string }) =>
  Boolean(exerciseOf(path, choice.exercise)) && path.levels.some((l) => l.id === choice.level);

/** The entries this path knows, oldest first. Others are passed over here, but stay stored. */
export const entriesOf = (path: Path, entries: Entry[]) =>
  entries.filter((e) => e.path === path.id && known(path, e)).sort((a, b) => a.endedAt - b.endedAt);

const pointsOf = (feel: Feel) => FEELS.find((f) => f.id === feel)?.points ?? 0;

/** The light of one pane. */
export function lightOf(path: Path, entries: Entry[], { exercise, level }: Choice): Light {
  const points = entriesOf(path, entries)
    .filter((e) => e.exercise === exercise && e.level === level)
    .reduce((sum, e) => sum + pointsOf(e.feel), 0);
  return points >= FULL ? "lit" : points > 0 ? "dim" : "dark";
}

/** What to propose next. */
export function nextChoice(path: Path, entries: Entry[]): Choice {
  const mine = entriesOf(path, entries);
  const open = (choice: Choice) => lightOf(path, mine, choice) !== "lit";
  const last = mine.at(-1);
  if (last) {
    const then = FEELS.find((f) => f.id === last.feel)?.then;
    const same = { exercise: last.exercise, level: last.level };
    if (then === "repeat" && open(same)) return same;
    // Deeper into the same exercise, but only once in a row: the one before was a different exercise.
    const before = mine.at(-2);
    if (then === "deepen" && before && before.exercise !== last.exercise) {
      const level = path.levels.find((l) => open({ exercise: last.exercise, level: l.id }));
      if (level && level !== path.levels[0]) return { exercise: last.exercise, level: level.id };
    }
  }
  for (const { id: level } of path.levels) {
    for (const { id: exercise } of path.exercises) if (open({ exercise, level })) return { exercise, level };
  }
  // The whole window is lit: what was done longest ago, at the longest length.
  const lastDone = (id: string) => mine.findLast((e) => e.exercise === id)?.endedAt ?? 0;
  const oldest = path.exercises.reduce((a, b) => (lastDone(b.id) < lastDone(a.id) ? b : a));
  return { exercise: oldest.id, level: path.levels.at(-1)!.id };
}

/** Adds an entry, once: the same id again changes nothing. */
export const withEntry = (entries: Entry[], entry: Entry) =>
  entries.some((e) => e.id === entry.id) ? entries : [...entries, entry];

// A session. Its id is given at the start and becomes the entry's id, so rating it twice, or in two
// tabs, cannot leave two entries.

type Common = { id: string; path: string; exercise: string; level: LevelId; seconds: number };
export type Session = Common &
  ({ state: "running"; endsAt: number } | { state: "paused"; remaining: number } | { state: "rating"; endedAt: number; note: string });

export function begin(path: Path, choice: Choice, id: string, now: number): Session {
  const seconds = minutesOf(path, choice.level) * 60;
  return { id, path: path.id, ...choice, seconds, state: "running", endsAt: now + seconds * 1000 };
}

const common = ({ id, path, exercise, level, seconds }: Session): Common => ({ id, path, exercise, level, seconds });

/** Milliseconds left. */
export function remainingOf(session: Session, now: number): number {
  if (session.state === "rating") return 0;
  const left = session.state === "running" ? session.endsAt - now : session.remaining;
  return Math.min(Math.max(0, left), session.seconds * 1000);
}

/** Moves a session whose time has run out to its rating. Safe to call any number of times. */
export function settle(session: Session, now: number): Session {
  if (session.state !== "running" || now < session.endsAt) return session;
  return { ...common(session), state: "rating", endedAt: session.endsAt, note: "" };
}

export function pause(session: Session, now: number): Session {
  const settled = settle(session, now);
  if (settled.state !== "running") return settled;
  return { ...common(settled), state: "paused", remaining: remainingOf(settled, now) };
}

export function resume(session: Session, now: number): Session {
  if (session.state !== "paused") return session;
  return { ...common(session), state: "running", endsAt: now + session.remaining };
}

export const withDraft = (session: Session, note: string): Session =>
  session.state === "rating" ? { ...session, note: note.slice(0, NOTE_LIMIT) } : session;

export function entryFrom(session: Session, feel: Feel): Entry | null {
  if (session.state !== "rating") return null;
  return { ...common(session), feel, note: session.note.trim(), endedAt: session.endedAt };
}

/** The moments at which the steps begin, in ms from the start, and the end last. */
export function boundaries(exercise: Exercise, seconds: number): number[] {
  const at = [0];
  let sum = 0;
  for (const step of exercise.steps) at.push(Math.round((sum += step.share) * seconds * 1000));
  return at;
}

/** Which step is on, given how much time is left. */
export function stepAt(exercise: Exercise, seconds: number, remaining: number): number {
  const elapsed = seconds * 1000 - remaining;
  const starts = boundaries(exercise, seconds).slice(0, -1);
  return starts.findLastIndex((at) => elapsed >= at);
}

// Reading back what a browser kept. Nothing there is trusted to have the right shape.

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isMoment = (x: unknown): x is number => typeof x === "number" && x >= 0 && x <= 8.64e15; // what a Date can hold
const isSeconds = (x: unknown): x is number => isMoment(x) && x >= 1 && x <= 86_400;

/** Whether the shape is an entry's. An unknown exercise or path is still an entry. */
export const isEntry = (x: unknown): x is Entry =>
  isObject(x) &&
  [x.id, x.path, x.exercise, x.level, x.note].every((v) => typeof v === "string") &&
  FEELS.some((f) => f.id === x.feel) &&
  isSeconds(x.seconds) &&
  isMoment(x.endedAt);

/** A session found on opening the page. One that was running waits in a pause, or for its rating if
 *  its time has passed; one that waited for a rating still does, with its draft. */
export function restore(path: Path, found: unknown, now: number): Session | null {
  if (!isObject(found) || typeof found.id !== "string" || found.path !== path.id || !isSeconds(found.seconds)) return null;
  const { exercise, level } = found;
  if (typeof exercise !== "string" || typeof level !== "string" || !known(path, { exercise, level })) return null;
  const session = found as unknown as Session;
  if (session.state === "running" && isMoment(session.endsAt)) return pause(session, now);
  if (session.state === "paused" && isMoment(session.remaining)) return { ...session, remaining: remainingOf(session, now) };
  if (session.state === "rating" && isMoment(session.endedAt) && typeof session.note === "string") return session;
  return null;
}

/** "3:00". Rounded up, so that zero shows only at the end. */
export function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
