<script setup lang="ts">
import { onMounted, ref } from "vue";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

const loading = ref(false);
const errorMsg = ref("");
const googleReady = ref(false);

/** Client ID público de Google (opcional). Sin él → modo demo. */
const clientId = import.meta.env.PUBLIC_GOOGLE_CLIENT_ID as string | undefined;
const isDemoAuth = !clientId;

type GoogleCredentialResponse = {
  credential: string;
};

function parseJwtPayload(token: string): {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
} {
  try {
    const base64 = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
    if (!base64) return {};
    return JSON.parse(atob(base64));
  } catch {
    return {};
  }
}

function persistSession(user: {
  id: string;
  name: string;
  email: string;
  photo: string | null;
}) {
  localStorage.setItem(STORAGE.hasSession, "1");
  localStorage.setItem(STORAGE.userId, user.id);
  localStorage.setItem(STORAGE.userName, user.name);
  localStorage.setItem(STORAGE.userEmail, user.email);
  if (user.photo) localStorage.setItem(STORAGE.userPhoto, user.photo);
  else localStorage.removeItem(STORAGE.userPhoto);
  localStorage.setItem(STORAGE.cloudSyncEnabled, "0");
}

function completeLogin(user: {
  id: string;
  name: string;
  email: string;
  photo: string | null;
}) {
  persistSession(user);
  loading.value = false;
  window.location.replace(appPath("/home"));
}

async function loadGoogleScript(): Promise<void> {
  if (document.getElementById("google-gsi")) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.id = "google-gsi";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("No se pudo cargar Google Sign-In"));
    document.head.appendChild(script);
  });
}

function handleGoogleCredential(response: GoogleCredentialResponse) {
  loading.value = true;
  errorMsg.value = "";
  const payload = parseJwtPayload(response.credential);
  completeLogin({
    id: payload.sub ?? "google-user",
    name: payload.name ?? "Usuario",
    email: payload.email ?? "",
    photo: payload.picture ?? null,
  });
}

async function initGoogle() {
  if (!clientId) return;
  try {
    await loadGoogleScript();
    const google = (
      window as unknown as {
        google?: {
          accounts: {
            id: {
              initialize: (cfg: Record<string, unknown>) => void;
              renderButton: (
                el: HTMLElement,
                cfg: Record<string, unknown>,
              ) => void;
            };
          };
        };
      }
    ).google;
    if (!google?.accounts?.id) {
      throw new Error("Google Identity no disponible");
    }
    google.accounts.id.initialize({
      client_id: clientId,
      callback: handleGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    const el = document.getElementById("google-btn");
    if (el) {
      google.accounts.id.renderButton(el, {
        theme: "outline",
        size: "large",
        width: 320,
        text: "continue_with",
        shape: "pill",
        locale: "es",
      });
    }
    googleReady.value = true;
  } catch (e) {
    errorMsg.value =
      e instanceof Error
        ? e.message
        : "No se pudo iniciar Google Sign-In. Usa el modo demo.";
  }
}

function continueDemo() {
  loading.value = true;
  errorMsg.value = "";
  window.setTimeout(() => {
    completeLogin({
      id: "demo-local",
      name: "Francisco",
      email: "demo@healthday.local",
      photo: null,
    });
  }, 400);
}

onMounted(() => {
  void initGoogle();
});
</script>

<template>
  <main
    class="relative flex min-h-dvh flex-col overflow-hidden px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]"
    aria-label="Login Healthday"
  >
    <div
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,var(--color-sun-soft)_0%,transparent_55%)]"
      aria-hidden="true"
    />

    <div
      class="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col justify-center"
    >
      <div class="mb-6 flex flex-col items-center text-center">
        <div class="mb-4 w-[min(68vw,220px)]">
          <img
            :src="appPath('/logo-transparent.png')"
            alt="Healthday"
            width="440"
            height="330"
            class="logo-img h-auto w-full object-contain bg-transparent"
            decoding="async"
          />
        </div>
        <p class="text-base leading-relaxed text-mute">
          Entra para usar Healthday en este dispositivo. Los datos se quedan en
          este navegador.
        </p>
      </div>

      <div
        v-show="!isDemoAuth"
        id="google-btn"
        class="mx-auto flex min-h-11 w-full justify-center"
        aria-label="Continuar con Google"
      />

      <button
        v-if="isDemoAuth"
        type="button"
        class="flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink disabled:opacity-60"
        :disabled="loading"
        @click="continueDemo"
      >
        <span
          class="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border-[1.5px] border-[#ea4335] text-[10px] font-bold text-[#ea4335]"
          aria-hidden="true"
          >G</span
        >
        {{ loading ? "Entrando…" : "Continuar con Google" }}
      </button>

      <p v-if="isDemoAuth" class="mt-2 text-center text-xs text-mute">
        Modo demo (sin
        <code class="rounded bg-white px-1">PUBLIC_GOOGLE_CLIENT_ID</code>).
        Simula el login local.
      </p>

      <p
        v-else-if="!googleReady && !errorMsg"
        class="mt-2 text-center text-xs text-mute"
      >
        Cargando Google Sign-In…
      </p>

      <p
        v-if="errorMsg"
        class="mt-4 text-center text-sm text-red-700"
        role="alert"
      >
        {{ errorMsg }}
      </p>
    </div>
  </main>
</template>

<style scoped>
  .logo-img {
    mix-blend-mode: multiply;
  }
</style>
