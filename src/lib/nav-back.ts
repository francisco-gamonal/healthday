import { appPath } from "./paths";

export type BackFrom = "home" | "progreso" | "plan";

export function resolveBackFrom(
  params: URLSearchParams = new URLSearchParams(window.location.search),
): BackFrom {
  const q = params.get("from");
  if (q === "progreso" || q === "plan" || q === "home") return q;
  if (params.get("plan")) return "plan";
  try {
    const path = new URL(document.referrer, window.location.origin).pathname;
    if (path.includes("/progreso")) return "progreso";
    if (path.includes("/plan")) return "plan";
  } catch {
    /* ignore */
  }
  return "home";
}

export function backHrefFor(from: BackFrom): string {
  if (from === "progreso") return appPath("/progreso");
  if (from === "plan") return appPath("/plan");
  return appPath("/home");
}

export function backLabelFor(from: BackFrom): string {
  if (from === "progreso") return "Regresar a Progreso";
  if (from === "plan") return "Regresar a Plan";
  return "Regresar a Hoy";
}
