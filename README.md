# Healthday

PWA de bienestar personal (sin red social): registra actividad, peso y glucosa, sigue un plan semanal y mira tu progreso. Local-first; sync en la nube opcional tras login con Google.

## Stack

- [Astro](https://astro.build/) 5 + islas [Vue](https://vuejs.org/) 3
- [Tailwind CSS](https://tailwindcss.com/) 4
- [@vite-pwa/astro](https://vite-pwa-org.netlify.app/) (manifest + service worker)
- Persistencia actual: `localStorage` (IndexedDB prevista)

## Requisitos

- Node.js 20+ (recomendado)
- npm

## Arranque

```bash
npm install
cp .env.example .env   # opcional: PUBLIC_GOOGLE_CLIENT_ID
npm run dev
```

Abre [http://127.0.0.1:4321](http://127.0.0.1:4321).

Sin `PUBLIC_GOOGLE_CLIENT_ID`, el login usa modo demo local.

## Scripts

| Comando           | Descripción              |
| ----------------- | ------------------------ |
| `npm run dev`     | Servidor de desarrollo   |
| `npm run build`   | Build de producción      |
| `npm run preview` | Previsualizar el build   |

## Pantallas

| Ruta          | Descripción                |
| ------------- | -------------------------- |
| `/`           | Splash → onboarding/login/home |
| `/onboarding` | Introducción               |
| `/login`      | Google / demo              |
| `/home`       | Hoy (resumen y atajos)     |
| `/actividad`  | Registrar actividad        |
| `/peso`       | Registrar peso             |
| `/glucosa`    | Registrar glucosa          |
| `/plan`       | Plan semanal               |
| `/progreso`   | Progreso                   |
| `/ajustes`    | Ajustes / instalar PWA     |

## Wireframes

Referencia de diseño en [`wireframes/`](./wireframes/) (`index.html`, `data-model.html`).

## Estructura

```
src/
  components/   # Vistas Vue + Splash Astro
  data/         # Tipos, schema, repositorios
  lib/          # Storage keys, helpers locales
  pages/        # Rutas Astro
  styles/       # Tailwind / tokens globales
public/         # Logo, iconos PWA
```

## Estado del MVP

- Circuito de pantallas listo (local-first).
- Pendiente: IndexedDB, Google Client ID real, sync en la nube.
