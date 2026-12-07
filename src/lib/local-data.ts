import { listActivities } from "./local-activities";
import { listGlucose } from "./local-glucose";
import { listPlanItems } from "./local-plan";
import { listWeights } from "./local-weights";

const HEALTH_KEYS = [
  "healthday:activitySessions",
  "healthday:weightEntries",
  "healthday:glucoseEntries",
  "healthday:planItems",
] as const;

export function exportHealthData(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      activities: listActivities().filter((a) => a.syncStatus !== "deleted"),
      weights: listWeights(),
      glucose: listGlucose(),
      plan: listPlanItems(),
    },
    null,
    2,
  );
}

export function downloadHealthData(): void {
  const blob = new Blob([exportHealthData()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `healthday-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function clearHealthData(): void {
  for (const key of HEALTH_KEYS) localStorage.removeItem(key);
}
