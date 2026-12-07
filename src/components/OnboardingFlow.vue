<script setup lang="ts">
import { computed, ref } from "vue";
import {
  Droplets,
  Dumbbell,
  Footprints,
  PersonStanding,
  Scale,
  Waves,
} from "@lucide/vue";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

const step = ref(0);
const glucoseEnabled = ref(true);
const totalSteps = 3;

const activityIcons = [
  { icon: Dumbbell, label: "Pesas" },
  { icon: Waves, label: "Natación" },
  { icon: PersonStanding, label: "Pádel" },
  { icon: Footprints, label: "Carrera" },
] as const;

const isLast = computed(() => step.value === totalSteps - 1);

function next() {
  if (!isLast.value) {
    step.value += 1;
    return;
  }
  finish(false);
}

function skip() {
  finish(true);
}

function finish(skipped: boolean) {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(STORAGE.onboardingDone, "1");
    localStorage.setItem(
      STORAGE.glucoseEnabled,
      skipped ? "0" : glucoseEnabled.value ? "1" : "0",
    );
  }
  window.location.replace(appPath("/login"));
}

function selectGlucose(value: boolean) {
  glucoseEnabled.value = value;
}
</script>

<template>
  <main
    class="relative flex min-h-dvh flex-col overflow-hidden px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]"
    aria-label="Onboarding Healthday"
  >
    <div
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,var(--color-sun-soft)_0%,transparent_50%)]"
      aria-hidden="true"
    />

    <div class="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col">
      <!-- Paso 1 -->
      <section
        v-show="step === 0"
        class="flex flex-1 flex-col items-center justify-center text-center"
      >
        <div class="mb-6 w-[min(70vw,240px)]">
          <img
            :src="appPath('/logo-transparent.png')"
            alt=""
            width="480"
            height="360"
            class="logo-img h-auto w-full object-contain bg-transparent"
            decoding="async"
          />
        </div>
        <h1 class="w-full text-2xl font-semibold text-navy">
          Constancia sin ruido
        </h1>
        <p class="mt-3 w-full max-w-sm text-base leading-relaxed text-mute">
          Registra movimiento, peso y, si quieres, glucosa. Solo para ti: sin
          retos ni redes.
        </p>
      </section>

      <!-- Paso 2 -->
      <section
        v-show="step === 1"
        class="flex flex-1 flex-col items-center justify-center text-center"
      >
        <h1 class="w-full text-2xl font-semibold text-navy">
          Qué puedes anotar
        </h1>
        <p class="mt-2 w-full text-base text-mute">
          Todo pensado para el día a día en casa y al aire libre.
        </p>
        <ul class="mt-6 w-full space-y-3 text-left">
          <li class="rounded-2xl border border-line bg-white px-4 py-3.5">
            <div class="flex items-start gap-3">
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal"
                aria-hidden="true"
              >
                <Dumbbell :size="20" :stroke-width="1.75" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="font-medium text-navy">Actividad</p>
                <p class="mt-0.5 text-sm text-mute">
                  Pesas, natación, pádel y carrera · cansancio en 4 niveles
                </p>
                <div
                  class="mt-2.5 flex flex-wrap gap-2"
                  aria-label="Tipos de actividad"
                >
                  <span
                    v-for="item in activityIcons"
                    :key="item.label"
                    class="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-xs text-ink"
                  >
                    <component
                      :is="item.icon"
                      :size="14"
                      :stroke-width="1.75"
                      class="text-teal"
                      aria-hidden="true"
                    />
                    {{ item.label }}
                  </span>
                </div>
              </div>
            </div>
          </li>
          <li class="rounded-2xl border border-line bg-white px-4 py-3.5">
            <div class="flex items-start gap-3">
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal"
                aria-hidden="true"
              >
                <Scale :size="20" :stroke-width="1.75" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="font-medium text-navy">Peso semanal</p>
                <p class="mt-0.5 text-sm text-mute">
                  Pensado para medirte los lunes
                </p>
              </div>
            </div>
          </li>
          <li class="rounded-2xl border border-line bg-white px-4 py-3.5">
            <div class="flex items-start gap-3">
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal"
                aria-hidden="true"
              >
                <Droplets :size="20" :stroke-width="1.75" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="font-medium text-navy">Glucosa (opcional)</p>
                <p class="mt-0.5 text-sm text-mute">
                  Antes, después o puntual · se puede ocultar por completo
                </p>
              </div>
            </div>
          </li>
        </ul>
      </section>

      <!-- Paso 3 -->
      <section
        v-show="step === 2"
        class="flex flex-1 flex-col items-center justify-center text-center"
      >
        <h1 class="w-full text-2xl font-semibold text-navy">¿Usas glucosa?</h1>
        <p class="mt-2 w-full text-base text-mute">
          Si la desactivas, no verás atajos ni historial de glucosa. Puedes
          cambiarlo luego en Ajustes.
        </p>
        <div
          class="mt-6 flex w-full flex-col gap-3"
          role="group"
          aria-label="Preferencia de glucosa"
        >
          <button
            type="button"
            class="rounded-2xl border px-4 py-3.5 text-center transition-colors"
            :class="
              glucoseEnabled
                ? 'border-teal bg-teal-soft text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="selectGlucose(true)"
          >
            <span class="font-medium">Sí, mostrarla</span>
            <span class="mt-0.5 block text-sm text-mute"
              >Aparecerá en el home y al registrar actividad</span
            >
          </button>
          <button
            type="button"
            class="rounded-2xl border px-4 py-3.5 text-center transition-colors"
            :class="
              !glucoseEnabled
                ? 'border-teal bg-teal-soft text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="selectGlucose(false)"
          >
            <span class="font-medium">No, ocultarla</span>
            <span class="mt-0.5 block text-sm text-mute"
              >La app se centra solo en movimiento y peso</span
            >
          </button>
        </div>
      </section>

      <div class="mt-auto flex flex-col gap-3 pt-8">
        <div class="flex justify-center gap-2" aria-hidden="true">
          <span
            v-for="i in totalSteps"
            :key="i"
            class="h-2 w-2 rounded-full transition-colors"
            :class="i - 1 === step ? 'bg-teal' : 'bg-line'"
          />
        </div>
        <button
          type="button"
          class="min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white"
          @click="next"
        >
          {{ isLast ? "Continuar" : "Siguiente" }}
        </button>
        <button
          type="button"
          class="min-h-11 w-full rounded-xl px-4 text-sm font-medium text-mute"
          @click="skip"
        >
          Saltar
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
  .logo-img {
    mix-blend-mode: multiply;
  }
</style>
