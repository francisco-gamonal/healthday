/**
 * Healthday — modelo de dominio MVP
 * Fuente de verdad local: IndexedDB. Nube opcional tras Google Sign-In.
 */

/** Tipos de actividad física del MVP */
export type ActivityType = "pesas" | "natacion" | "padel" | "carrera";

/** Percepción de cansancio (4 niveles) */
export type FatigueLevel = "suave" | "normal" | "exigente" | "agotado";

/** Momento de una medición de glucosa */
export type GlucoseMoment = "antes" | "despues" | "puntual";

/** Comida a la que se puede vincular una glucosa */
export type MealType = "desayuno" | "almuerzo" | "cena";

/** Contexto del vínculo (actividad física o comida) */
export type GlucoseLinkKind = "actividad" | "comida" | "ninguna";

/** Preferencias y perfil de la única persona por cuenta */
export interface UserSettings {
  id: "settings";
  /** UID de Google si hay sesión; null en modo solo local sin login */
  userId: string | null;
  displayName: string | null;
  email: string | null;
  photoUrl: string | null;
  /** Si false, glucosa no aparece en UI ni en historial filtrable */
  glucoseEnabled: boolean;
  /** Sync a la nube solo si true y hay userId */
  cloudSyncEnabled: boolean;
  weightUnit: "kg";
  /** Onboarding completado */
  onboardingDone: boolean;
  updatedAt: string; // ISO-8601
}

/** Sesión de actividad registrada */
export interface ActivitySession {
  id: string; // uuid
  type: ActivityType;
  /** Día local YYYY-MM-DD */
  date: string;
  /** HH:mm local */
  startTime: string;
  endTime: string;
  fatigue: FatigueLevel;
  notes: string | null;
  /** IDs de glucosa vinculadas (antes/después), si aplica */
  glucoseBeforeId: string | null;
  glucoseAfterId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Para sync: pending | synced | deleted */
  syncStatus: SyncStatus;
}

/** Peso corporal (pensando en lunes; fecha libre por si se mide otro día) */
export interface WeightEntry {
  id: string;
  /** Día de la medición YYYY-MM-DD */
  date: string;
  kg: number;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

/** Registro de glucosa (opcional según settings) */
export interface GlucoseEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  valueMgDl: number;
  moment: GlucoseMoment;
  /** Qué se vincula: actividad física, comida, o nada (puntual suelto) */
  linkKind: GlucoseLinkKind;
  /** Sesión de actividad si linkKind === "actividad" */
  activitySessionId: string | null;
  /** Comida si linkKind === "comida" */
  mealType: MealType | null;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

/**
 * Ítem del plan semanal (qué “toca” un día).
 * Distinto de ActivitySession: plan = intención; sesión = hecho.
 */
export interface PlanItem {
  id: string;
  date: string; // YYYY-MM-DD
  type: ActivityType;
  /** Franja orientativa, ej. "07:30" o null */
  plannedTime: string | null;
  label: string | null; // ej. "casa", "piscina"
  /** Si el usuario marcó la sesión como hecha / vinculó un registro */
  completedSessionId: string | null;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export type SyncStatus = "pending" | "synced" | "deleted";

/** Cola local de cambios pendientes de subir */
export interface SyncQueueItem {
  id: string;
  collection: "activitySessions" | "weightEntries" | "glucoseEntries" | "planItems" | "settings";
  recordId: string;
  operation: "upsert" | "delete";
  payload: unknown;
  updatedAt: string;
}

/** Agregados de lectura para Home / Progreso (no se persisten) */
export interface DaySummary {
  date: string;
  planItems: PlanItem[];
  sessions: ActivitySession[];
  weight: WeightEntry | null;
  glucoseEntries: GlucoseEntry[];
}
