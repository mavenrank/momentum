# Rules for agents working on this codebase

1. **Never read, list, search or open the owner's planner data.** That covers the Tauri data folder
   (`%APPDATA%\org.mavenrank.momentum\`, or whatever folder Settings → Data points to), any
   `momentum-data` repo, and the browser's IndexedDB. Develop against a fresh store or a throwaway
   folder in a temp dir; `tests/application/generate_year_dataset.py` builds a realistic one.
2. **No AI attribution anywhere**: no `Co-Authored-By`, no "Generated with …" in commits, PRs, the
   changelog or code.
3. Short conventional commits (`docs/CONTRIBUTING.md`). A release is its own `chore: release X.Y.Z`
   commit that bumps `VERSION.txt`, `package.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`
   (the `momentum` package) and `src-tauri/tauri.conf.json`, and adds a `CHANGELOG.txt` entry
   (Keep a Changelog + semver).
4. Every planner write goes through `executePlannerCommand` in `src/lib/application/commands.ts`. The
   UI and the CLI (`bun run momentum …`, `scripts/momentum.ts`) share it, so a rule lives there once,
   as a pure function with a test.
5. Storage has two backends behind one `Repository` interface (`src/lib/persistence/`): Dexie/IndexedDB
   in the browser, a folder of JSON in the Tauri shell. A change to the stored shape needs a Dexie
   schema version, a path through `migrations.ts` for older backups, and the same change to
   `tauriStore.ts` and `scripts/momentum-data.mjs`, which share the folder layout.
6. Checks: `bun run check` (types, lint, unit tests, a few seconds) after each change;
   `bun run check:full` adds the Python CLI suite; build Tauri (`bun run tauri build --debug --no-bundle`)
   only when `src-tauri/` or the shell's storage changed. Don't run several builds or browsers at
   once, and stop any server you start.
7. Push to the `github` remote (`mavenrank/momentum`). The `codeberg` remote is fetch-only.
8. Habits and journaling belong to the owner's separate app, `better.` (`../better`). Don't add them
   back here. Cross-device sync and the phone version will follow `better.`'s design, after the
   audit and bug-fix pass; see `docs/ROADMAP.md`.
