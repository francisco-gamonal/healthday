<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ArrowLeft } from "@lucide/vue";
import {
  formatWeightDate,
  mondayOfWeek,
  todayKey,
} from "../lib/dates";
import { getWeight, listRecentWeights, saveWeight } from "../lib/local-weights";
import {
  backHrefFor,
  backLabelFor,
  resolveBackFrom,
  type BackFrom,
} from "../lib/nav-back";
import type { WeightEntry } from "../data/types";

const date = ref(todayKey());
const maxDate = todayKey();
const kgInput = ref("");
const recent = ref<WeightEntry[]>([]);
const backFrom = ref<BackFrom>("home");
const editingId = ref<string | null>(null);
const errorMsg = ref("");
const saved = ref(false);
const saving = ref(false);
const savedKg = ref(0);

const dateLabel = computed(() => formatWeightDate(date.value));
const isSuggestedMonday = computed(() => {
  return date.value === todayKey(mondayOfWeek());
});
const backHref = computed(() => backHrefFor(backFrom.value));
const backLabel = computed(() => backLabelFor(backFrom.value));

onMounted(() => {
  const params = new URLSearchParams(window.location.search);
  backFrom.value = resolveBackFrom(params);
  const existing = params.get("id") ? getWeight(params.get("id") as string) : null;
  if (existing) {
    editingId.value = existing.id;
    date.value = existing.date <= maxDate ? existing.date : maxDate;
    kgInput.value = formatKgForInput(existing.kg);
  } else {
    const monday = todayKey(mondayOfWeek());
    date.value = monday <= maxDate ? monday : maxDate;
    const last = listRecentWeights(1)[0];
    if (last) kgInput.value = formatKgForInput(last.kg);
  }
  recent.value = listRecentWeights(5);
});

function formatKgForInput(kg: number): string {
  return kg.toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

function formatKgDisplay(kg: number): string {
  return `${formatKgForInput(kg)} kg`;
}

function parseKg(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 20 || n > 300) return null;
  return Math.round(n * 10) / 10;
}

function close() {
  window.location.href = backHref.value;
}

function save() {
  errorMsg.value = "";
  const kg = parseKg(kgInput.value);
  if (kg === null) {
    errorMsg.value = "Introduce un peso válido en kg (por ejemplo 72,4).";
    return;
  }
  if (!date.value) {
    errorMsg.value = "Elige una fecha.";
    return;
  }
  if (date.value > maxDate) {
    errorMsg.value = "La fecha no puede ser futura.";
    return;
  }

  saving.value = true;
  try {
    const entry = saveWeight({
      id: editingId.value ?? undefined,
      date: date.value,
      kg,
    });
    savedKg.value = entry.kg;
    recent.value = listRecentWeights(5);
    saved.value = true;
  } catch {
    errorMsg.value = "No se pudo guardar. Inténtalo de nuevo.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main
    class="relative mx-auto flex min-h-dvh max-w-md flex-col bg-cream px-5 pb-8 pt-[max(1rem,env(safe-area-inset-top))]"
    aria-label="Peso semanal"
  >
    <header class="mb-5 flex items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-teal"
        @click="close"
      >
        <ArrowLeft :size="18" :stroke-width="2" aria-hidden="true" />
        Regresar
      </button>
      <h1 class="text-[15px] font-semibold text-navy">
        {{ editingId ? "Corregir peso" : "Peso semanal" }}
      </h1>
      <span class="w-14" aria-hidden="true" />
    </header>

    <section
      v-if="saved"
      class="flex flex-1 flex-col items-center justify-center text-center"
    >
      <p class="text-2xl font-semibold text-navy">Peso guardado</p>
      <p class="mt-3 text-base text-mute">
        {{ formatKgDisplay(savedKg) }} · {{ dateLabel }}
      </p>
      <button
        type="button"
        class="mt-8 min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white"
        @click="close"
      >
        {{ backLabel }}
      </button>
    </section>

    <form
      v-else
      class="flex flex-1 flex-col gap-5"
      @submit.prevent="save"
    >
      <p class="text-sm leading-relaxed text-mute">
        Medición pensada para los lunes. Puedes ajustar la fecha si hace falta.
      </p>

      <label class="flex flex-col gap-1.5 text-xs text-mute">
        Fecha
        <input
          v-model="date"
          type="date"
          :max="maxDate"
          class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
          required
        />
        <span v-if="isSuggestedMonday" class="text-[11px] text-teal">
          Lunes de esta semana
        </span>
      </label>

      <label class="flex flex-col gap-1.5 text-xs text-mute">
        Peso (kg)
        <input
          v-model="kgInput"
          type="text"
          inputmode="decimal"
          placeholder="72,4"
          class="min-h-16 rounded-xl border border-line bg-white px-3 text-center text-3xl font-semibold text-navy placeholder:text-mute/50"
          required
        />
      </label>

      <section class="rounded-2xl border border-line bg-white p-4">
        <h2 class="text-[15px] font-semibold text-navy">Últimas semanas</h2>

        <div
          v-if="recent.length === 0"
          class="mt-3 rounded-xl border border-dashed border-line px-4 py-5 text-center"
        >
          <p class="text-sm text-mute">Aún no hay pesos guardados.</p>
          <p class="mt-1 text-sm text-mute">El primero aparecerá aquí.</p>
        </div>

        <ul v-else class="mt-2 divide-y divide-line">
          <li
            v-for="entry in recent"
            :key="entry.id"
            class="flex items-center justify-between py-2.5 text-sm"
          >
            <span class="text-mute">{{ formatWeightDate(entry.date) }}</span>
            <span class="font-medium text-navy">{{
              formatKgDisplay(entry.kg)
            }}</span>
          </li>
        </ul>
      </section>

      <p v-if="errorMsg" class="text-sm text-red-700" role="alert">
        {{ errorMsg }}
      </p>

      <div class="mt-auto pt-2">
        <button
          type="submit"
          class="min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white disabled:opacity-60"
          :disabled="saving"
        >
          {{ saving ? "Guardando…" : editingId ? "Guardar cambios" : "Guardar peso" }}
        </button>
      </div>
    </form>
  </main>
</template>
