import type { GlucoseLinkKind, GlucoseMoment, MealType } from "../data/types";

export const GLUCOSE_MOMENTS: { value: GlucoseMoment; label: string }[] = [
  { value: "antes", label: "Antes de actividad" },
  { value: "despues", label: "Después" },
  { value: "puntual", label: "Puntual" },
];

/** Vínculos permitidos cuando el momento es Antes o Después */
export const GLUCOSE_CONTEXT_LINKS: {
  value: Exclude<GlucoseLinkKind, "ninguna">;
  label: string;
}[] = [
  { value: "actividad", label: "Actividad física" },
  { value: "comida", label: "Comida" },
];

export const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: "desayuno", label: "Desayuno" },
  { value: "almuerzo", label: "Almuerzo" },
  { value: "cena", label: "Cena" },
];

export function mealLabel(meal: MealType): string {
  return MEAL_OPTIONS.find((m) => m.value === meal)?.label ?? meal;
}
