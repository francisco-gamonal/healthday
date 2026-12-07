import type { ActivitySession } from "../data/types";
import { STORAGE } from "./storage-keys";

const KEY = "healthday:activitySessions";

function readAll(): ActivitySession[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ActivitySession[];
  } catch {
    return [];
  }
}

export function listActivities(): ActivitySession[] {
  return readAll();
}

export function getActivity(id: string): ActivitySession | null {
  return (
    readAll().find((a) => a.id === id && a.syncStatus !== "deleted") ?? null
  );
}

export function saveActivity(
  session: Omit<ActivitySession, "createdAt" | "updatedAt" | "syncStatus"> & {
    id?: string;
  },
): ActivitySession {
  const now = new Date().toISOString();
  const all = readAll();
  const existing = session.id
    ? all.find((a) => a.id === session.id)
    : undefined;
  const full: ActivitySession = {
    ...session,
    id: session.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    syncStatus: "pending",
  };
  const next = all.filter((a) => a.id !== full.id);
  next.unshift(full);
  localStorage.setItem(KEY, JSON.stringify(next));
  return full;
}

export function activitiesForDate(date: string): ActivitySession[] {
  return listActivities().filter((a) => a.date === date && a.syncStatus !== "deleted");
}

export function latestActivity(): ActivitySession | null {
  const all = listActivities().filter((a) => a.syncStatus !== "deleted");
  if (all.length === 0) return null;
  return [...all].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.startTime < b.startTime ? 1 : -1;
  })[0];
}

/** Última sesión anterior a `beforeDate` (para historial en Home). */
export function latestActivityBefore(beforeDate: string): ActivitySession | null {
  const all = listActivities().filter(
    (a) => a.syncStatus !== "deleted" && a.date < beforeDate,
  );
  if (all.length === 0) return null;
  return [...all].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.startTime < b.startTime ? 1 : -1;
  })[0];
}

export function deleteActivity(id: string): void {
  try {
    const raw = localStorage.getItem(KEY);
    const all = raw ? (JSON.parse(raw) as ActivitySession[]) : [];
    const next = all.map((a) =>
      a.id === id
        ? {
            ...a,
            syncStatus: "deleted" as const,
            updatedAt: new Date().toISOString(),
          }
        : a,
    );
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/** Reexport key name if needed elsewhere */
export { KEY as ACTIVITIES_STORAGE_KEY, STORAGE };
