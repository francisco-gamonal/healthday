import type { ActivityType, FatigueLevel } from "../data/types";

export const ACTIVITY_OPTIONS: { value: ActivityType; label: string }[] = [
  { value: "pesas", label: "Pesas" },
  { value: "natacion", label: "Natación" },
  { value: "padel", label: "Pádel" },
  { value: "carrera", label: "Carrera" },
];

export const FATIGUE_OPTIONS: { value: FatigueLevel; label: string }[] = [
  { value: "suave", label: "Suave" },
  { value: "normal", label: "Normal" },
  { value: "exigente", label: "Exigente" },
  { value: "agotado", label: "Agotado" },
];

export function activityLabel(type: ActivityType): string {
  return ACTIVITY_OPTIONS.find((o) => o.value === type)?.label ?? type;
}
