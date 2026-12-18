import { describe, expect, test } from "bun:test";

import {
  META_FILE,
  MONTHS_DIR,
  assemble,
  diffFiles,
  projectToFiles,
  serialise,
  type MonthFile,
  type StoreContents,
} from "./tauriStore";
import type { DailyTask, PlannerData } from "../../types/planner";

const NOW = "2026-08-04T10:00:00.000Z";

function task(id: string, overrides: Partial<DailyTask> = {}): DailyTask {
  return {
    id,
    title: id,
    status: "pool",
    relationships: { dependsOn: [], blocks: [], related: [] },
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function data(overrides: Partial<PlannerData> = {}): PlannerData {
  return {
    version: 4,
    daily: {},
    weekly: {},
    domains: [{ id: "d1", name: "Work", color: "#287c76", createdAt: NOW, archived: false }],
    areas: [{ id: "a1", name: "General", domainId: "d1", color: "#287c76", createdAt: NOW, archived: false }],
    pursuits: [],
    nextTaskId: 1,
    updatedAt: NOW,
    ...overrides,
  };
}

/** Reads a set of projected files back the way the loader would. */
function parse(files: Map<string, string>): StoreContents {
  const months: Record<string, MonthFile> = {};
  for (const [path, contents] of files) {
    if (path.startsWith(`${MONTHS_DIR}/`)) {
      months[path.slice(MONTHS_DIR.length + 1).replace(/\.json$/, "")] = JSON.parse(
        contents,
      ) as MonthFile;
    }
  }

  const read = <T>(name: string, fallback: T): T => {
    const raw = files.get(name);
    return raw ? (JSON.parse(raw) as T) : fallback;
  };

  return {
    meta: read(META_FILE, null),
    domains: read("domains.json", []),
    areas: read("areas.json", []),
    pursuits: read("pursuits.json", []),
    weekly: read("weeks.json", {}),
    months,
  };
}

describe("serialise", () => {
  test("sorts keys so a diff only ever shows a real change", () => {
    expect(serialise({ b: 1, a: 2 })).toBe(serialise({ a: 2, b: 1 }));
  });

  test("matches what momentum-data.mjs writes: two spaces and a trailing newline", () => {
    expect(serialise({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });

  test("sorts nested keys too", () => {
    expect(serialise({ outer: { z: 1, a: 2 } })).toBe(serialise({ outer: { a: 2, z: 1 } }));
  });
});

describe("projectToFiles", () => {
  test("files a task under the month it was created, not the one it is scheduled in", () => {
    const files = projectToFiles(
      data({
        daily: {
          "2026-08-04": {
            date: "2026-08-04",
            tasks: [
              task("T-20260804-0001", {
                createdAt: "2026-08-04T09:00:00.000Z",
                scheduledDate: "2026-12-25",
                status: "scheduled",
              }),
            ],
          },
        },
      }),
    );

    expect(files.has(`${MONTHS_DIR}/2026-08.json`)).toBe(true);
    expect(files.has(`${MONTHS_DIR}/2026-12.json`)).toBe(false);
  });

  test("skips a day with no tasks", () => {
    const files = projectToFiles(
      data({
        daily: {
          "2026-08-04": { date: "2026-08-04", tasks: [] },
        },
      }),
    );

    expect(files.has(`${MONTHS_DIR}/2026-08.json`)).toBe(false);
  });

  test("writes no Habit or Journal data", () => {
    const files = projectToFiles(
      data({ daily: { "2026-08-04": { date: "2026-08-04", tasks: [task("T-20260804-0001")] } } }),
    );

    expect(files.has("habits.json")).toBe(false);
    expect(files.has("habit-logs.json")).toBe(false);
    expect(JSON.parse(files.get(`${MONTHS_DIR}/2026-08.json`) ?? "{}")).toEqual({
      tasks: [expect.objectContaining({ id: "T-20260804-0001" })],
    });
  });

  test("orders tasks by id so the file does not churn on reload", () => {
    const build = (ids: string[]) =>
      projectToFiles(
        data({
          daily: {
            "2026-08-04": {
              date: "2026-08-04",
              tasks: ids.map((id) => task(id)),
            },
          },
        }),
      ).get(`${MONTHS_DIR}/2026-08.json`);

    expect(build(["T-20260804-0002", "T-20260804-0001"])).toBe(
      build(["T-20260804-0001", "T-20260804-0002"]),
    );
  });
});

describe("round trip", () => {
  test("survives a write and a read", () => {
    const original = data({
      daily: {
        "2026-08-04": {
          date: "2026-08-04",
          tasks: [task("T-20260804-0001", { title: "Ship it", status: "doing", area: "a1", pursuitId: "p1" })],
        },
      },
      weekly: { "2026-08-03": { weekStart: "2026-08-03", notes: "Quiet week" } },
      pursuits: [{ id: "p1", name: "Launch", homeAreaId: "a1", participatingAreaIds: [], status: "active", createdAt: NOW, updatedAt: NOW }],
      nextTaskId: 2,
    });

    const restored = assemble(parse(projectToFiles(original)));

    expect(Object.keys(restored.daily)).toEqual(["2026-08-04"]);
    expect(restored.daily["2026-08-04"].tasks.map((t) => t.id)).toEqual(["T-20260804-0001"]);
    expect(restored.daily["2026-08-04"].tasks[0].title).toBe("Ship it");
    expect(restored.weekly["2026-08-03"].notes).toBe("Quiet week");
    expect(restored.domains.map((domain) => domain.name)).toContain("Work");
    expect(restored.pursuits[0].name).toBe("Launch");
    expect(restored.daily["2026-08-04"].tasks[0].pursuitId).toBe("p1");
  });

  test("ignores journal notes in month files from earlier versions", () => {
    const restored = assemble({
      ...parse(projectToFiles(data())),
      months: {
        "2026-08": {
          tasks: [task("T-20260804-0001")],
          notes: { "2026-08-04": { note: "old journal", taskReferences: [] } },
        },
      },
    });

    expect(restored.daily["2026-08-04"]).toEqual({
      date: "2026-08-04",
      tasks: [expect.objectContaining({ id: "T-20260804-0001" })],
    });
  });

  test("rebuilds the id counter from the tasks on disk", () => {
    const original = data({
      daily: {
        "2026-08-04": {
          date: "2026-08-04",
          tasks: [task("T-20260804-0042")],
        },
      },
      // Deliberately stale, as it would be after a hand-edit or a half-sync.
      nextTaskId: 1,
    });

    expect(assemble(parse(projectToFiles(original))).nextTaskId).toBe(43);
  });
});

describe("diffFiles", () => {
  const withTask = (month: string, id: string, title = id) =>
    projectToFiles(
      data({
        daily: {
          [`${month}-04`]: {
            date: `${month}-04`,
            tasks: [task(id, { title, createdAt: `${month}-04T09:00:00.000Z` })],
          },
        },
      }),
    );

  test("leaves an untouched month alone", () => {
    const before = new Map([...withTask("2026-07", "T-20260704-0001")]);
    const after = new Map([
      ...withTask("2026-07", "T-20260704-0001"),
      [`${MONTHS_DIR}/2026-08.json`, serialise({ tasks: [] })],
    ]);

    const changes = diffFiles(before, after);

    expect([...changes.write.keys()]).toEqual([`${MONTHS_DIR}/2026-08.json`]);
    expect(changes.remove).toEqual([]);
  });

  test("rewrites a month whose contents changed", () => {
    const changes = diffFiles(
      withTask("2026-08", "T-20260804-0001"),
      withTask("2026-08", "T-20260804-0001", "renamed"),
    );

    expect([...changes.write.keys()]).toContain(`${MONTHS_DIR}/2026-08.json`);
  });

  test("removes a month that no longer has anything in it", () => {
    const changes = diffFiles(withTask("2026-08", "T-20260804-0001"), projectToFiles(data()));

    expect(changes.remove).toEqual([`${MONTHS_DIR}/2026-08.json`]);
  });

  test("writes nothing when nothing moved", () => {
    const files = withTask("2026-08", "T-20260804-0001");
    const changes = diffFiles(files, withTask("2026-08", "T-20260804-0001"));

    expect(changes.write.size).toBe(0);
    expect(changes.remove).toEqual([]);
  });
});
