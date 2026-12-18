# Roadmap

Momentum is a local-first personal planner: tasks, a three-day and weekly Planner, a Calendar, and
Domains, Areas and Pursuits to organize work. Habits and journaling live in a separate app, `better.`.

## Done

- **0.4–0.6:** model-first rebuild: IndexedDB storage with tasks stored as their own rows,
  natural-language quick add, the three-day Planner, Week view, time-blocking, and folder backups.
- **0.7:** a shared command layer with safety checks, used by both the UI and a CLI, and a
  year-scale test dataset. The Tauri desktop shell stores data as a folder of JSON.
- **0.8–0.9:** Domains, Areas and Pursuits; the All Tasks table; task pages with related tasks and
  follow-ups; the side-by-side Calendar.
- **0.10:** Habits and Journal removed; they now live in `better.`.

## Now: audit

A full pass over the code and the UI, looking for:

- Bugs, especially in planner interactions, scheduling, and storage.
- Over-complication: code that can be smaller, abstractions with one user, duplicated logic
  (for example `scripts/momentum-data.mjs` and `tauriStore.ts` both define the folder layout).
- UI inconsistencies and rough edges.
- Anything that would block sync (see below).

## Next: bug-fix pass

Fix what the audit and the owner's own testing turn up, until there is a version solid enough to
build sync on.

## Then: sync across devices

Modeled on `better.`'s sync, which works well. Work that has to come first:

- **One storage format** that the browser, the desktop shell and the CLI all read and sync through.
  Today there are several (see `docs/AUDIT-2026-12.md`).
- **Mergeable records.** IndexedDB rows carry `updatedAt` and keep deletions as tombstones
  (`deletedAt`). The Tauri folder store has neither per-row stamps nor tombstones.
- **Task IDs.** IDs pair a shared counter (`nextTaskId`) with a two-character device tag, which has
  only 1,296 values, and every device writes the counter. Check both against `better.`'s scheme.

## After: phone version

A mobile build, following `better.`'s Android work.
