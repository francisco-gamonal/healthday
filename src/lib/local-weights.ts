import type { WeightEntry } from "../data/types";

const KEY = "healthday:weightEntries";

function readAll(): WeightEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WeightEntry[];
  } catch {
    return [];
  }
}

export function listWeights(): WeightEntry[] {
  return readAll().filter((w) => w.syncStatus !== "deleted");
}

export function getWeight(id: string): WeightEntry | null {
  return listWeights().find((w) => w.id === id) ?? null;
}

export function listRecentWeights(limit = 6): WeightEntry[] {
  return [...listWeights()]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, limit);
}

export function getWeightByDate(date: string): WeightEntry | null {
  return listWeights().find((w) => w.date === date) ?? null;
}

/** Un peso por fecha. Si llega un id, se actualiza ese registro. */
export function saveWeight(input: {
  id?: string;
  date: string;
  kg: number;
}): WeightEntry {
  const now = new Date().toISOString();
  const all = readAll();
  const byId = input.id
    ? all.find((w) => w.id === input.id && w.syncStatus !== "deleted")
    : undefined;
  const byDate = all.find(
    (w) =>
      w.date === input.date &&
      w.syncStatus !== "deleted" &&
      w.id !== byId?.id,
  );
  const full: WeightEntry = {
    id: byId?.id ?? byDate?.id ?? input.id ?? crypto.randomUUID(),
    date: input.date,
    kg: input.kg,
    createdAt: byId?.createdAt ?? byDate?.createdAt ?? now,
    updatedAt: now,
    syncStatus: "pending",
  };
  const drop = new Set(
    [full.id, byId && byId.id !== full.id ? byId.id : null, byDate?.id].filter(
      (id): id is string => Boolean(id),
    ),
  );
  const next = all.filter((w) => !drop.has(w.id));
  next.unshift(full);
  localStorage.setItem(KEY, JSON.stringify(next));
  return full;
}

export function deleteWeight(id: string): void {
  try {
    const raw = localStorage.getItem(KEY);
    const all = raw ? (JSON.parse(raw) as WeightEntry[]) : [];
    const next = all.map((w) =>
      w.id === id
        ? {
            ...w,
            syncStatus: "deleted" as const,
            updatedAt: new Date().toISOString(),
          }
        : w,
    );
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
