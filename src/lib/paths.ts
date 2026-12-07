/** `base` de Vite, siempre con barra final (`/` o `/healthday/`). */
export function baseUrl(): string {
  const raw = import.meta.env.BASE_URL ?? "/";
  if (!raw || raw === "/") return "/";
  return raw.endsWith("/") ? raw : `${raw}/`;
}

/** Prefija el `base` (`/` en local, `/healthday/` en GitHub Pages). */
export function appPath(path = "/"): string {
  const base = baseUrl();
  if (!path || path === "/") return base;
  const suffix = path.startsWith("/") ? path.slice(1) : path;
  return `${base}${suffix}`;
}
