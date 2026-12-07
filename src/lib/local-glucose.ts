import type { GlucoseEntry } from "../data/types";

const KEY = "healthday:glucoseEntries";

function readAll(): GlucoseEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as GlucoseEntry[];
  } catch {
    return [];
  }
}

export function listGlucose(): GlucoseEntry[] {
  return readAll().filter((g) => g.syncStatus !== "deleted");
}

export function getGlucose(id: string): GlucoseEntry | null {
  return listGlucose().find((g) => g.id === id) ?? null;
}

export function saveGlucose(
  input: Omit<GlucoseEntry, "createdAt" | "updatedAt" | "syncStatus"> & {
    id?: string;
  },
): GlucoseEntry {
  const now = new Date().toISOString();
  const all = readAll();
  const existing = input.id ? all.find((g) => g.id === input.id) : undefined;
  const full: GlucoseEntry = {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    syncStatus: "pending",
  };
  const next = all.filter((g) => g.id !== full.id);
  next.unshift(full);
  localStorage.setItem(KEY, JSON.stringify(next));
  return full;
}

export function deleteGlucose(id: string): void {
  try {
    const raw = localStorage.getItem(KEY);
    const all = raw ? (JSON.parse(raw) as GlucoseEntry[]) : [];
    const next = all.map((g) =>
      g.id === id
        ? {
            ...g,
            syncStatus: "deleted" as const,
            updatedAt: new Date().toISOString(),
          }
        : g,
    );
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
