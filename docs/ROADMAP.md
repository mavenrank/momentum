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

- **Task IDs that cannot collide.** IDs come from one counter (`nextTaskId`) plus a per-device tag.
  Two devices offline could still both hand out the same counter value, so the merge has to be
  checked against this.
- **Mergeable records.** Every record carries `updatedAt`, and deletions are kept as tombstones
  (`deletedAt`) in IndexedDB. The Tauri folder store has no tombstones yet.
- **One storage format** that both the browser and the desktop shell sync through.

## After: phone version

A mobile build, following `better.`'s Android work.
