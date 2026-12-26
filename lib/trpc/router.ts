// The tRPC router: the traces of exercises on the account. The database comes in through the context,
// so the tests can put another in its place.

import { initTRPC, TRPCError } from "@trpc/server";
import { PRACTICE_CONSENT_VERSION } from "../consent";
import { NOTE_LIMIT } from "../exercises/engine";
import { MAX_ENTRIES_PER_REQUEST, readEntry } from "../exercises/incoming";
import { isId } from "../guard";

export type Context = { userId: string | null; records: typeof import("../db/practice") };

const t = initTRPC.context<Context>().create({
  // Never a stack trace, also in development.
  isDev: false,
  // Only the code goes out. A database error carries the query's parameters in its message.
  errorFormatter: ({ shape }) => ({ ...shape, message: shape.data.code }),
});

const signedIn = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { userId: ctx.userId } });
});

const noConsent = () => new TRPCError({ code: "FORBIDDEN" });

/** Turns a reader that answers null into the check of an input. */
const input = <T>(read: (value: unknown) => T | null) => (value: unknown): T => {
  const found = read(value);
  if (found === null) throw new Error("Not the expected input");
  return found;
};

const fields = (value: unknown) => (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
const idInput = input((value) => {
  const { id } = fields(value);
  return typeof id === "string" && isId(id) ? { id: id.toLowerCase() } : null;
});
const noteInput = input((value) => {
  const { id, note } = fields(value);
  if (typeof id !== "string" || !isId(id) || typeof note !== "string" || note.length > NOTE_LIMIT) return null;
  return { id: id.toLowerCase(), note };
});
const entriesInput = input((value) => {
  if (!Array.isArray(value) || value.length > MAX_ENTRIES_PER_REQUEST) return null;
  const entries = value.map(readEntry);
  return entries.every((e) => e !== null) ? entries : null;
});
const consentInput = input((value) => {
  const { accepted, version } = fields(value);
  return accepted === true && version === PRACTICE_CONSENT_VERSION ? { accepted, version } : null;
});

export const appRouter = t.router({
  practice: t.router({
    /** Whether the traces may be kept here, and those that are. */
    list: signedIn.query(async ({ ctx }) => {
      const consent = await ctx.records.practiceConsent(ctx.userId);
      return { consent, entries: consent.given ? await ctx.records.listEntries(ctx.userId) : [] };
    }),
    put: signedIn.input(input(readEntry)).mutation(async ({ ctx, input: entry }) => {
      if (!(await ctx.records.putEntry(ctx.userId, entry))) throw noConsent();
    }),
    importMany: signedIn.input(entriesInput).mutation(async ({ ctx, input: entries }) => {
      if (!(await ctx.records.importEntries(ctx.userId, entries))) throw noConsent();
    }),
    setNote: signedIn.input(noteInput).mutation(async ({ ctx, input: { id, note } }) => {
      const result = await ctx.records.changeEntryNote(ctx.userId, id, note);
      if (result === "missing") throw new TRPCError({ code: "NOT_FOUND" });
      if (result === "no-consent") throw noConsent();
    }),
    remove: signedIn.input(idInput).mutation(({ ctx, input: { id } }) => ctx.records.deleteEntry(ctx.userId, id)),
    consent: signedIn.query(({ ctx }) => ctx.records.practiceConsent(ctx.userId)),
    giveConsent: signedIn.input(consentInput).mutation(async ({ ctx }) => {
      // The account may have been deleted meanwhile, with its sign-in cookie still valid.
      if (!(await ctx.records.givePracticeConsent(ctx.userId))) throw new TRPCError({ code: "UNAUTHORIZED" });
    }),
    withdrawConsent: signedIn.mutation(({ ctx }) => ctx.records.withdrawPracticeConsent(ctx.userId)),
  }),
});

export type AppRouter = typeof appRouter;
export const createCaller = t.createCallerFactory(appRouter);
