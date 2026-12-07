<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Download, LogOut, Trash2, User } from "@lucide/vue";
import AppTabBar from "./AppTabBar.vue";
import { clearHealthData, downloadHealthData } from "../lib/local-data";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

const name = ref("Usuario");
const email = ref("");
const photo = ref<string | null>(null);
const glucoseEnabled = ref(false);
const installHint = ref("");
const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function load() {
  name.value = localStorage.getItem(STORAGE.userName) || "Usuario";
  email.value = localStorage.getItem(STORAGE.userEmail) || "Sin correo";
  photo.value = localStorage.getItem(STORAGE.userPhoto);
  glucoseEnabled.value = localStorage.getItem(STORAGE.glucoseEnabled) === "1";
}

function toggleGlucose() {
  glucoseEnabled.value = !glucoseEnabled.value;
  localStorage.setItem(
    STORAGE.glucoseEnabled,
    glucoseEnabled.value ? "1" : "0",
  );
}

function exportData() {
  downloadHealthData();
}

function eraseAll() {
  if (
    !confirm(
      "¿Borrar actividad, peso, glucosa y plan de este navegador? No se puede deshacer.",
    )
  ) {
    return;
  }
  clearHealthData();
  window.location.replace(appPath("/"));
}

async function installApp() {
  if (deferredPrompt.value) {
    await deferredPrompt.value.prompt();
    const choice = await deferredPrompt.value.userChoice;
    installHint.value =
      choice.outcome === "accepted"
        ? "Instalación iniciada."
        : "Puedes instalarla más tarde desde el menú del navegador.";
    deferredPrompt.value = null;
    return;
  }
  installHint.value =
    "En iPhone: Compartir → Añadir a pantalla de inicio. En Android: menú del navegador → Instalar app.";
}

function logout() {
  localStorage.setItem(STORAGE.hasSession, "0");
  localStorage.removeItem(STORAGE.userId);
  localStorage.removeItem(STORAGE.userName);
  localStorage.removeItem(STORAGE.userEmail);
  localStorage.removeItem(STORAGE.userPhoto);
  window.location.replace(appPath("/login"));
}

onMounted(() => {
  load();
  window.addEventListener("beforeinstallprompt", ((e: Event) => {
    e.preventDefault();
    deferredPrompt.value = e as BeforeInstallPromptEvent;
  }) as EventListener);
});
</script>

<template>
  <div class="relative min-h-dvh bg-cream pb-24">
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_80%_0%,var(--color-sun-soft)_0%,transparent_55%)]"
      aria-hidden="true"
    />

    <main
      class="relative mx-auto max-w-md px-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
      aria-label="Ajustes"
    >
      <h1 class="mb-4 text-2xl font-semibold text-navy">Ajustes</h1>

      <!-- Perfil -->
      <section class="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-line"
        >
          <img
            v-if="photo"
            :src="photo"
            alt=""
            class="h-full w-full object-cover"
          />
          <User
            v-else
            :size="22"
            :stroke-width="1.75"
            class="text-mute"
            aria-hidden="true"
          />
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-ink">{{ name }}</p>
          <p class="truncate text-sm text-mute">{{ email }}</p>
        </div>
      </section>

      <!-- Preferencias -->
      <section class="mb-4 rounded-2xl border border-line bg-white p-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-ink">Mostrar glucosa</p>
            <p class="text-xs text-mute">Oculta registros y atajos</p>
          </div>
          <button
            type="button"
            role="switch"
            class="relative h-6 w-10 shrink-0 rounded-full transition-colors"
            :class="glucoseEnabled ? 'bg-teal' : 'bg-line'"
            :aria-checked="glucoseEnabled"
            aria-label="Mostrar glucosa"
            @click="toggleGlucose"
          >
            <span
              class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
              :class="glucoseEnabled ? 'translate-x-4' : 'translate-x-0'"
            />
          </button>
        </div>

        <div
          class="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3"
        >
          <p class="text-sm font-semibold text-ink">Unidad de peso</p>
          <span class="text-sm text-mute">kg</span>
        </div>
      </section>

      <!-- Instalar PWA -->
      <section class="mb-4 rounded-2xl border border-line bg-white p-4">
        <div class="flex items-start gap-3">
          <Download
            :size="20"
            :stroke-width="1.75"
            class="mt-0.5 shrink-0 text-teal"
            aria-hidden="true"
          />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-ink">Instalar en el móvil</p>
            <p class="mt-0.5 text-xs text-mute">
              Añadir Healthday a la pantalla de inicio
            </p>
            <button
              type="button"
              class="mt-3 min-h-10 rounded-xl border border-line bg-cream px-3 text-sm font-medium text-navy"
              @click="installApp"
            >
              Cómo instalar
            </button>
            <p v-if="installHint" class="mt-2 text-xs text-mute">
              {{ installHint }}
            </p>
          </div>
        </div>
      </section>

      <section class="mb-4 rounded-2xl border border-line bg-white p-4">
        <p class="text-sm font-semibold text-ink">Dónde están tus datos</p>
        <p class="mt-1 text-xs leading-relaxed text-mute">
          Actividad, peso, glucosa y plan viven solo en este navegador. Si
          borras los datos del sitio, se pierden. No hay copia en un servidor.
        </p>
        <button
          type="button"
          class="mt-3 min-h-10 w-full rounded-xl border border-line bg-cream px-3 text-sm font-medium text-navy"
          @click="exportData"
        >
          Exportar historial
        </button>
        <button
          type="button"
          class="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-[#b45309]"
          @click="eraseAll"
        >
          <Trash2 :size="16" :stroke-width="1.75" aria-hidden="true" />
          Borrar todo
        </button>
      </section>

      <nav class="mb-4 flex flex-col gap-2 text-sm" aria-label="Información">
        <a :href="appPath('/privacidad')" class="font-medium text-teal">Privacidad</a>
        <a :href="appPath('/aviso')" class="font-medium text-teal">Aviso médico</a>
        <a :href="appPath('/contacto')" class="font-medium text-teal">Contacto</a>
      </nav>

      <button
        type="button"
        class="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-navy"
        @click="logout"
      >
        <LogOut :size="18" :stroke-width="1.75" aria-hidden="true" />
        Cerrar sesión
      </button>
    </main>

    <AppTabBar active="settings" />
  </div>
</template>
