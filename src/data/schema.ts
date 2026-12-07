/**
 * Esquema IndexedDB (Dexie / idb) — versión 1
 *
 * DB name: healthday
 * Estrategia: write local first → si cloudSyncEnabled, encolar SyncQueueItem
 */

export const DB_NAME = "healthday";
export const DB_VERSION = 1;

export const STORES = {
  settings: "settings",
  activitySessions: "activitySessions",
  weightEntries: "weightEntries",
  glucoseEntries: "glucoseEntries",
  planItems: "planItems",
  syncQueue: "syncQueue",
} as const;

/**
 * Índices por store (keyPath → índices secundarios)
 *
 * settings:          keyPath id
 * activitySessions:  id, date, type, syncStatus, [date+type]
 * weightEntries:     id, date (único por día en lógica de app), syncStatus
 * glucoseEntries:    id, date, linkKind, activitySessionId, mealType, syncStatus
 * planItems:         id, date, type, syncStatus
 * syncQueue:         id, collection, updatedAt
 */
export const STORE_INDEXES = {
  settings: {
    keyPath: "id",
    indexes: [] as const,
  },
  activitySessions: {
    keyPath: "id",
    indexes: ["date", "type", "syncStatus", "[date+type]"] as const,
  },
  weightEntries: {
    keyPath: "id",
    indexes: ["date", "syncStatus"] as const,
  },
  glucoseEntries: {
    keyPath: "id",
    indexes: ["date", "linkKind", "activitySessionId", "mealType", "syncStatus"] as const,
  },
  planItems: {
    keyPath: "id",
    indexes: ["date", "type", "syncStatus"] as const,
  },
  syncQueue: {
    keyPath: "id",
    indexes: ["collection", "updatedAt"] as const,
  },
} as const;

/** Valores por defecto al instalar / primer arranque */
export const DEFAULT_SETTINGS = {
  id: "settings" as const,
  userId: null,
  displayName: null,
  email: null,
  photoUrl: null,
  glucoseEnabled: false,
  cloudSyncEnabled: false,
  weightUnit: "kg" as const,
  onboardingDone: false,
};
