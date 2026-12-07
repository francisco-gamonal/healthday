import type { ActivityType, PlanItem } from "../data/types";

const KEY = "healthday:planItems";

function readAll(): PlanItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as PlanItem[];
  } catch {
    return [];
  }
}

function writeAll(all: PlanItem[]): void {
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function listPlanItems(): PlanItem[] {
  return readAll().filter((p) => p.syncStatus !== "deleted");
}

export function getPlanItem(id: string): PlanItem | null {
  return listPlanItems().find((p) => p.id === id) ?? null;
}

export function planItemsForDate(date: string): PlanItem[] {
  return listPlanItems()
    .filter((p) => p.date === date)
    .sort((a, b) => {
      const ta = a.plannedTime ?? "99:99";
      const tb = b.plannedTime ?? "99:99";
      return ta.localeCompare(tb);
    });
}

/** Próximo día (> afterDate) con algo planificado. */
export function nextPlanDate(afterDate: string): string | null {
  const dates = [
    ...new Set(
      listPlanItems()
        .map((p) => p.date)
        .filter((d) => d > afterDate),
    ),
  ].sort();
  return dates[0] ?? null;
}

export function savePlanItem(
  input: Omit<PlanItem, "createdAt" | "updatedAt" | "syncStatus"> & {
    id?: string;
    createdAt?: string;
  },
): PlanItem {
  const now = new Date().toISOString();
  const existing = input.id
    ? readAll().find((p) => p.id === input.id)
    : undefined;
  const full: PlanItem = {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    syncStatus: "pending",
  };
  const all = readAll().filter((p) => p.id !== full.id);
  all.unshift(full);
  writeAll(all);
  return full;
}

/** Vincula una sesión hecha a un ítem del plan (o al primer pendiente del mismo tipo/día). */
export function linkSessionToPlan(opts: {
  sessionId: string;
  date: string;
  type: ActivityType;
  planId?: string | null;
}): PlanItem | null {
  const items = planItemsForDate(opts.date);
  const target =
    (opts.planId
      ? items.find((p) => p.id === opts.planId)
      : undefined) ??
    items.find((p) => p.type === opts.type && !p.completedSessionId);

  if (!target) return null;

  return savePlanItem({
    ...target,
    completedSessionId: opts.sessionId,
  });
}

export function clearPlanCompletion(planId: string): PlanItem | null {
  const item = getPlanItem(planId);
  if (!item) return null;
  return savePlanItem({
    ...item,
    completedSessionId: null,
  });
}

/** Si se borra una sesión, el ítem del plan vuelve a pendiente. */
export function unlinkSessionFromPlan(sessionId: string): void {
  for (const item of listPlanItems()) {
    if (item.completedSessionId === sessionId) {
      savePlanItem({
        ...item,
        completedSessionId: null,
      });
    }
  }
}

/**
 * Empareja sesiones del día con ítems pendientes del mismo tipo
 * (útil si se registró actividad antes de existir el enlace).
 */
export function reconcilePlanWithSessions(
  date: string,
  sessions: { id: string; type: ActivityType }[],
): void {
  const usedSessionIds = new Set(
    planItemsForDate(date)
      .map((p) => p.completedSessionId)
      .filter(Boolean) as string[],
  );

  for (const session of sessions) {
    if (usedSessionIds.has(session.id)) continue;
    const linked = linkSessionToPlan({
      sessionId: session.id,
      date,
      type: session.type,
    });
    if (linked) usedSessionIds.add(session.id);
  }
}

export function deletePlanItem(id: string): void {
  const all = readAll().map((p) =>
    p.id === id
      ? {
          ...p,
          syncStatus: "deleted" as const,
          updatedAt: new Date().toISOString(),
        }
      : p,
  );
  writeAll(all);
}
