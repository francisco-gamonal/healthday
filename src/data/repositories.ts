/**
 * Contratos de repositorio — implementación local (IndexedDB) primero.
 * CloudAdapter solo se usa si settings.cloudSyncEnabled && settings.userId.
 */

import type {
  ActivitySession,
  ActivityType,
  DaySummary,
  GlucoseEntry,
  PlanItem,
  UserSettings,
  WeightEntry,
} from "./types";

export interface SettingsRepository {
  get(): Promise<UserSettings>;
  update(patch: Partial<Omit<UserSettings, "id">>): Promise<UserSettings>;
}

export interface ActivityRepository {
  listByDate(date: string): Promise<ActivitySession[]>;
  listRange(fromDate: string, toDate: string): Promise<ActivitySession[]>;
  get(id: string): Promise<ActivitySession | null>;
  upsert(session: Omit<ActivitySession, "createdAt" | "updatedAt" | "syncStatus"> & { id?: string }): Promise<ActivitySession>;
  softDelete(id: string): Promise<void>;
}

export interface WeightRepository {
  getByDate(date: string): Promise<WeightEntry | null>;
  listRecent(limit: number): Promise<WeightEntry[]>;
  upsert(entry: Omit<WeightEntry, "createdAt" | "updatedAt" | "syncStatus"> & { id?: string }): Promise<WeightEntry>;
  softDelete(id: string): Promise<void>;
}

export interface GlucoseRepository {
  listByDate(date: string): Promise<GlucoseEntry[]>;
  listRange(fromDate: string, toDate: string): Promise<GlucoseEntry[]>;
  upsert(entry: Omit<GlucoseEntry, "createdAt" | "updatedAt" | "syncStatus"> & { id?: string }): Promise<GlucoseEntry>;
  softDelete(id: string): Promise<void>;
}

export interface PlanRepository {
  listByDate(date: string): Promise<PlanItem[]>;
  listWeek(weekStartDate: string): Promise<PlanItem[]>;
  upsert(item: Omit<PlanItem, "createdAt" | "updatedAt" | "syncStatus"> & { id?: string }): Promise<PlanItem>;
  linkSession(planItemId: string, sessionId: string): Promise<PlanItem>;
  softDelete(id: string): Promise<void>;
}

/** Lecturas compuestas para pantallas */
export interface QueryService {
  daySummary(date: string): Promise<DaySummary>;
  sessionsThisWeek(weekStartDate: string): Promise<ActivitySession[]>;
  countByType(fromDate: string, toDate: string): Promise<Record<ActivityType, number>>;
}

/**
 * Sync en background:
 * 1. Cada escritura local marca syncStatus=pending y encola SyncQueueItem
 * 2. flush() sube cola al backend (Firestore/Supabase/API propia)
 * 3. pull() trae cambios remotos y resuelve por updatedAt (last-write-wins MVP)
 */
export interface CloudSyncService {
  flush(): Promise<{ pushed: number; errors: number }>;
  pull(): Promise<{ pulled: number }>;
  isOnline(): boolean;
}
