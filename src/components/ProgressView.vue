<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "@lucide/vue";
import type { ActivitySession, GlucoseEntry, WeightEntry } from "../data/types";
import AppTabBar from "./AppTabBar.vue";
import { activityLabel, FATIGUE_OPTIONS } from "../lib/activity-labels";
import {
  formatWeightDate,
  isCurrentWeek,
  isDateInWeek,
  MONTHS_SHORT,
  parseDateKey,
  shiftWeek,
  todayKey,
  weekDays,
  weekRangeLabel,
  weekdayLetter,
} from "../lib/dates";
import { GLUCOSE_MOMENTS, mealLabel } from "../lib/glucose-labels";
import { deleteActivity, listActivities } from "../lib/local-activities";
import { deleteGlucose, listGlucose } from "../lib/local-glucose";
import { unlinkSessionFromPlan } from "../lib/local-plan";
import { deleteWeight, listWeights } from "../lib/local-weights";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

type Tab = "actividad" | "peso" | "glucosa";

const WEIGHT_PAGE = 5;
const GLUCOSE_PAGE = 5;

const tab = ref<Tab>("actividad");
const glucoseEnabled = ref(false);
const sessions = ref<ActivitySession[]>([]);
const weights = ref<WeightEntry[]>([]);
const glucose = ref<GlucoseEntry[]>([]);
const weekAnchor = ref(new Date());
const weightVisibleCount = ref(WEIGHT_PAGE);
const glucoseVisibleCount = ref(GLUCOSE_PAGE);

const week = computed(() => weekDays(weekAnchor.value));
const rangeLabel = computed(() => weekRangeLabel(weekAnchor.value));
const atCurrentWeek = computed(() => isCurrentWeek(weekAnchor.value));
const showWeekNav = computed(() => tab.value === "actividad");

const sessionsByDay = computed(() => {
  const map = new Map<string, number>();
  for (const day of week.value) {
    map.set(todayKey(day), 0);
  }
  for (const s of sessions.value) {
    if (map.has(s.date)) map.set(s.date, (map.get(s.date) ?? 0) + 1);
  }
  return map;
});

const maxDayCount = computed(() => {
  let max = 0;
  for (const n of sessionsByDay.value.values()) max = Math.max(max, n);
  return Math.max(max, 1);
});

const weekSessions = computed(() =>
  [...sessions.value]
    .filter((s) => isDateInWeek(s.date, weekAnchor.value))
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.startTime < b.startTime ? 1 : -1;
    }),
);

/** Historial de peso: más reciente primero. */
const weightHistory = computed(() =>
  [...weights.value].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  ),
);

/** Lista paginada (5 + Ver más). */
const visibleWeightHistory = computed(() =>
  weightHistory.value.slice(0, weightVisibleCount.value),
);

const hasMoreWeights = computed(
  () => weightVisibleCount.value < weightHistory.value.length,
);

/** Gráfica: solo las 5 últimas (antiguas → nuevas). */
const weightChart = computed(() =>
  [...weightHistory.value].slice(0, WEIGHT_PAGE).reverse(),
);

const weightChartMin = computed(() => {
  if (weightChart.value.length === 0) return 0;
  return Math.min(...weightChart.value.map((w) => w.kg));
});

const weightChartMax = computed(() => {
  if (weightChart.value.length === 0) return 1;
  return Math.max(...weightChart.value.map((w) => w.kg));
});

const weightDelta = computed(() => {
  if (weightChart.value.length < 2) return null;
  const first = weightChart.value[0].kg;
  const last = weightChart.value[weightChart.value.length - 1].kg;
  return Math.round((last - first) * 10) / 10;
});

function weightVsPrevious(indexInVisible: number): number | null {
  const newer = visibleWeightHistory.value[indexInVisible];
  const older = weightHistory.value[indexInVisible + 1];
  if (!newer || !older) return null;
  return Math.round((newer.kg - older.kg) * 10) / 10;
}

function loadMoreWeights() {
  weightVisibleCount.value += WEIGHT_PAGE;
}

const glucoseHistory = computed(() =>
  [...glucose.value].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.time < b.time ? 1 : -1;
  }),
);

const visibleGlucoseHistory = computed(() =>
  glucoseHistory.value.slice(0, glucoseVisibleCount.value),
);

const hasMoreGlucose = computed(
  () => glucoseVisibleCount.value < glucoseHistory.value.length,
);

const glucoseChart = computed(() =>
  [...glucoseHistory.value].slice(0, GLUCOSE_PAGE).reverse(),
);

const glucoseChartMin = computed(() => {
  if (glucoseChart.value.length === 0) return 0;
  return Math.min(...glucoseChart.value.map((g) => g.valueMgDl));
});

const glucoseChartMax = computed(() => {
  if (glucoseChart.value.length === 0) return 1;
  return Math.max(...glucoseChart.value.map((g) => g.valueMgDl));
});

const glucoseDelta = computed(() => {
  if (glucoseChart.value.length < 2) return null;
  const first = glucoseChart.value[0].valueMgDl;
  const last = glucoseChart.value[glucoseChart.value.length - 1].valueMgDl;
  return last - first;
});

function loadMoreGlucose() {
  glucoseVisibleCount.value += GLUCOSE_PAGE;
}

function glucoseVsPrevious(indexInVisible: number): number | null {
  const newer = visibleGlucoseHistory.value[indexInVisible];
  const older = glucoseHistory.value[indexInVisible + 1];
  if (!newer || !older) return null;
  return newer.valueMgDl - older.valueMgDl;
}

function prevWeek() {
  weekAnchor.value = shiftWeek(weekAnchor.value, -1);
}

function nextWeek() {
  if (atCurrentWeek.value) return;
  weekAnchor.value = shiftWeek(weekAnchor.value, 1);
}

function fatigueLabel(value: string): string {
  return FATIGUE_OPTIONS.find((f) => f.value === value)?.label ?? value;
}

function momentLabel(value: string): string {
  return GLUCOSE_MOMENTS.find((m) => m.value === value)?.label ?? value;
}

function durationLabel(s: ActivitySession): string {
  const [sh, sm] = s.startTime.split(":").map(Number);
  const [eh, em] = s.endTime.split(":").map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  if (!Number.isFinite(mins) || mins <= 0) return s.startTime;
  return `${mins} min · ${fatigueLabel(s.fatigue)}`;
}

function glucoseLinkLabel(g: GlucoseEntry): string {
  if (g.linkKind === "comida" && g.mealType) return mealLabel(g.mealType);
  if (g.linkKind === "actividad") {
    const session = sessions.value.find((s) => s.id === g.activitySessionId);
    if (session) return `${activityLabel(session.type)} · ${session.startTime}`;
    return "Actividad";
  }
  return "Sin vínculo";
}

function whenLabel(date: string): string {
  if (date === todayKey()) return "Hoy";
  return formatWeightDate(date);
}

function formatKg(kg: number): string {
  return kg.toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

function glucoseBarHeight(value: number): number {
  const min = glucoseChartMin.value;
  const max = glucoseChartMax.value;
  if (max <= min) return 70;
  const pad = Math.max((max - min) * 0.15, 4);
  const lo = min - pad;
  const hi = max + pad;
  return Math.max(8, ((value - lo) / (hi - lo)) * 100);
}

function weightBarHeight(kg: number): number {
  const min = weightChartMin.value;
  const max = weightChartMax.value;
  if (max <= min) return 70;
  const pad = Math.max((max - min) * 0.15, 0.3);
  const lo = min - pad;
  const hi = max + pad;
  return Math.max(8, ((kg - lo) / (hi - lo)) * 100);
}

function weightShortLabel(date: string): string {
  const d = parseDateKey(date);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

function load() {
  glucoseEnabled.value = localStorage.getItem(STORAGE.glucoseEnabled) === "1";
  sessions.value = listActivities().filter((a) => a.syncStatus !== "deleted");
  weights.value = listWeights();
  glucose.value = listGlucose();
  if (weightVisibleCount.value > weights.value.length) {
    weightVisibleCount.value = Math.max(weights.value.length, WEIGHT_PAGE);
  }
  if (glucoseVisibleCount.value > glucose.value.length) {
    glucoseVisibleCount.value = Math.max(glucose.value.length, GLUCOSE_PAGE);
  }
  if (!glucoseEnabled.value && tab.value === "glucosa") tab.value = "actividad";
}

function editSession(id: string) {
  window.location.href = appPath(
    `/actividad?id=${encodeURIComponent(id)}&from=progreso`,
  );
}

function editWeight(id: string) {
  window.location.href = appPath(`/peso?id=${encodeURIComponent(id)}&from=progreso`);
}

function editGlucose(id: string) {
  window.location.href = appPath(
    `/glucosa?id=${encodeURIComponent(id)}&from=progreso`,
  );
}

function removeSession(id: string) {
  if (!confirm("¿Eliminar esta sesión del historial?")) return;
  deleteActivity(id);
  unlinkSessionFromPlan(id);
  load();
}

function removeWeight(id: string) {
  if (!confirm("¿Eliminar este peso del historial?")) return;
  deleteWeight(id);
  load();
}

function removeGlucose(id: string) {
  if (!confirm("¿Eliminar este registro de glucosa?")) return;
  deleteGlucose(id);
  load();
}

const registerHref = computed(() => {
  if (tab.value === "peso") return appPath("/peso?from=progreso");
  if (tab.value === "glucosa") return appPath("/glucosa?from=progreso");
  return appPath("/actividad?from=progreso");
});

const registerLabel = computed(() => {
  if (tab.value === "peso") return "Registrar peso";
  if (tab.value === "glucosa") return "Registrar glucosa";
  return "Registrar actividad";
});

function goRegister() {
  window.location.href = registerHref.value;
}

onMounted(load);
</script>

<template>
  <div class="relative min-h-dvh bg-cream pb-24">
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_20%_0%,var(--color-sun-soft)_0%,transparent_55%)]"
      aria-hidden="true"
    />

    <main
      class="relative mx-auto max-w-md px-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
      aria-label="Progreso"
    >
      <h1 class="mb-3 text-2xl font-semibold text-navy">Progreso</h1>

      <div
        v-if="showWeekNav"
        class="mb-4 flex items-center justify-between gap-2"
      >
        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-navy"
          aria-label="Semana anterior"
          @click="prevWeek"
        >
          <ChevronLeft :size="18" :stroke-width="2" aria-hidden="true" />
        </button>
        <p class="text-sm text-mute">
          {{ rangeLabel }}
          <span v-if="atCurrentWeek" class="text-teal"> · Esta semana</span>
        </p>
        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-navy disabled:opacity-40"
          aria-label="Semana siguiente"
          :disabled="atCurrentWeek"
          @click="nextWeek"
        >
          <ChevronRight :size="18" :stroke-width="2" aria-hidden="true" />
        </button>
      </div>

      <div class="mb-4 flex items-center gap-2">
        <div
          class="flex min-w-0 flex-1 flex-wrap gap-2"
          role="tablist"
          aria-label="Filtro"
        >
          <button
            type="button"
            role="tab"
            class="min-h-9 rounded-full border px-3 py-1.5 text-sm transition-colors"
            :class="
              tab === 'actividad'
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            :aria-selected="tab === 'actividad'"
            @click="tab = 'actividad'"
          >
            Actividad
          </button>
          <button
            type="button"
            role="tab"
            class="min-h-9 rounded-full border px-3 py-1.5 text-sm transition-colors"
            :class="
              tab === 'peso'
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            :aria-selected="tab === 'peso'"
            @click="tab = 'peso'"
          >
            Peso
          </button>
          <button
            v-if="glucoseEnabled"
            type="button"
            role="tab"
            class="min-h-9 rounded-full border px-3 py-1.5 text-sm transition-colors"
            :class="
              tab === 'glucosa'
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            :aria-selected="tab === 'glucosa'"
            @click="tab = 'glucosa'"
          >
            Glucosa
          </button>
        </div>
        <button
          type="button"
          class="ml-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-teal"
          :aria-label="registerLabel"
          :title="registerLabel"
          @click="goRegister"
        >
          <Plus :size="16" :stroke-width="2.25" aria-hidden="true" />
        </button>
      </div>

      <!-- ACTIVIDAD -->
      <template v-if="tab === 'actividad'">
        <section class="mb-4 rounded-2xl border border-line bg-white p-4">
          <h2 class="mb-3 text-[15px] font-semibold text-navy">
            Sesiones de la semana
          </h2>
          <div
            class="flex h-24 items-end justify-between gap-1"
            role="img"
            :aria-label="`Sesiones por día · ${rangeLabel}`"
          >
            <div
              v-for="day in week"
              :key="todayKey(day)"
              class="flex flex-1 flex-col items-center gap-1"
            >
              <div class="flex h-16 w-full items-end justify-center">
                <div
                  class="w-3/5 max-w-6 rounded-t-md bg-teal/80"
                  :style="{
                    height: `${Math.max(
                      4,
                      ((sessionsByDay.get(todayKey(day)) ?? 0) / maxDayCount) *
                        100,
                    )}%`,
                    opacity:
                      (sessionsByDay.get(todayKey(day)) ?? 0) === 0 ? 0.2 : 1,
                  }"
                />
              </div>
              <span class="text-[10px] text-mute">{{ weekdayLetter(day) }}</span>
              <span
                class="flex h-2 items-center justify-center"
                aria-hidden="true"
              >
                <span
                  v-if="(sessionsByDay.get(todayKey(day)) ?? 0) > 0"
                  class="h-1.5 w-1.5 rounded-full bg-teal"
                />
              </span>
            </div>
          </div>
          <p class="mt-2 text-center text-[11px] text-mute">
            Sesiones / día
          </p>
        </section>

        <section class="rounded-2xl border border-line bg-white p-4">
          <h2 class="mb-1 text-[15px] font-semibold text-navy">
            Historial de la semana
          </h2>
          <div
            v-if="weekSessions.length === 0"
            class="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center"
          >
            <p class="text-sm text-mute">
              No hay sesiones en esta semana.
            </p>
            <a
              :href="appPath('/actividad?from=progreso')"
              class="mt-2 inline-block text-sm font-medium text-teal"
              >Registrar actividad</a
            >
          </div>
          <ul v-else class="mt-1 divide-y divide-line">
            <li
              v-for="s in weekSessions"
              :key="s.id"
              class="flex items-start justify-between gap-3 py-3"
            >
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-ink">
                  {{ activityLabel(s.type) }}
                </p>
                <p class="text-sm text-mute">{{ durationLabel(s) }}</p>
                <p v-if="s.notes" class="mt-0.5 text-sm text-ink">{{ s.notes }}</p>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <span class="text-sm text-mute">{{ whenLabel(s.date) }}</span>
                <button
                  type="button"
                  class="text-mute"
                  :aria-label="`Corregir ${activityLabel(s.type)}`"
                  @click="editSession(s.id)"
                >
                  <Pencil :size="16" :stroke-width="1.75" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="text-mute"
                  :aria-label="`Eliminar ${activityLabel(s.type)}`"
                  @click="removeSession(s.id)"
                >
                  <Trash2 :size="16" :stroke-width="1.75" aria-hidden="true" />
                </button>
              </div>
            </li>
          </ul>
        </section>
      </template>

      <!-- PESO (evolución a largo plazo, no semanal) -->
      <template v-else-if="tab === 'peso'">
        <section class="mb-4 rounded-2xl border border-line bg-white p-4">
          <div class="mb-3 flex items-baseline justify-between gap-2">
            <h2 class="text-[15px] font-semibold text-navy">Evolución</h2>
            <p v-if="weightDelta !== null" class="text-xs text-mute">
              {{ weightDelta > 0 ? "+" : "" }}{{ formatKg(weightDelta) }} kg
            </p>
          </div>
          <div
            v-if="weightChart.length === 0"
            class="rounded-xl border border-dashed border-line px-4 py-6 text-center"
          >
            <p class="text-sm text-mute">Aún no hay pesos para graficar.</p>
            <a
              :href="appPath('/peso?from=progreso')"
              class="mt-2 inline-block text-sm font-medium text-teal"
              >Registrar peso</a
            >
          </div>
          <template v-else>
            <div
              class="flex h-28 items-end justify-between gap-1"
              role="img"
              aria-label="Evolución del peso · 5 últimas mediciones"
            >
              <div
                v-for="(w, i) in weightChart"
                :key="w.id"
                class="flex min-w-0 flex-1 flex-col items-center gap-1"
              >
                <span
                  class="text-[9px] font-medium"
                  :class="
                    i === weightChart.length - 1 ? 'text-teal' : 'text-navy'
                  "
                  >{{ formatKg(w.kg) }}</span
                >
                <div class="flex h-16 w-full items-end justify-center">
                  <div
                    class="w-3/5 max-w-7 rounded-t-md"
                    :class="
                      i === weightChart.length - 1 ? 'bg-teal' : 'bg-teal/70'
                    "
                    :style="{ height: `${weightBarHeight(w.kg)}%` }"
                    :aria-label="`${formatKg(w.kg)} kg · ${weightShortLabel(w.date)}`"
                  />
                </div>
                <span class="truncate text-[9px] text-mute">{{
                  weightShortLabel(w.date)
                }}</span>
              </div>
            </div>
            <p class="mt-2 text-center text-[11px] text-mute">
              {{
                weightChart.length === 1
                  ? "Última medición (kg)"
                  : `Últimas ${weightChart.length} mediciones (kg)`
              }}
            </p>
          </template>
        </section>

        <section class="rounded-2xl border border-line bg-white p-4">
          <h2 class="mb-1 text-[15px] font-semibold text-navy">
            Historial de peso
          </h2>
          <div
            v-if="weightHistory.length === 0"
            class="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center"
          >
            <p class="text-sm text-mute">Aún no hay pesos guardados.</p>
            <a
              :href="appPath('/peso?from=progreso')"
              class="mt-2 inline-block text-sm font-medium text-teal"
              >Registrar peso</a
            >
          </div>
          <template v-else>
            <ul class="mt-1 divide-y divide-line">
              <li
                v-for="(w, i) in visibleWeightHistory"
                :key="w.id"
                class="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div class="min-w-0">
                  <p class="text-mute">{{ formatWeightDate(w.date) }}</p>
                  <p
                    v-if="weightVsPrevious(i) !== null"
                    class="text-[11px]"
                    :class="
                      (weightVsPrevious(i) ?? 0) < 0
                        ? 'text-teal'
                        : (weightVsPrevious(i) ?? 0) > 0
                          ? 'text-[#b45309]'
                          : 'text-mute'
                    "
                  >
                    {{ (weightVsPrevious(i) ?? 0) > 0 ? "+" : ""
                    }}{{ formatKg(weightVsPrevious(i) ?? 0) }} kg
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-semibold text-navy"
                    >{{ formatKg(w.kg) }} kg</span
                  >
                  <button
                    type="button"
                    class="text-mute"
                    :aria-label="`Corregir peso del ${formatWeightDate(w.date)}`"
                    @click="editWeight(w.id)"
                  >
                    <Pencil
                      :size="16"
                      :stroke-width="1.75"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    class="text-mute"
                    :aria-label="`Eliminar peso del ${formatWeightDate(w.date)}`"
                    @click="removeWeight(w.id)"
                  >
                    <Trash2
                      :size="16"
                      :stroke-width="1.75"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </li>
            </ul>
            <button
              v-if="hasMoreWeights"
              type="button"
              class="mt-3 min-h-10 w-full rounded-xl border border-line bg-cream text-sm font-medium text-teal"
              @click="loadMoreWeights"
            >
              Ver más
            </button>
          </template>
        </section>
      </template>

      <!-- GLUCOSA (evolución a largo plazo, como el peso) -->
      <template v-else>
        <section class="mb-4 rounded-2xl border border-line bg-white p-4">
          <div class="mb-3 flex items-baseline justify-between gap-2">
            <h2 class="text-[15px] font-semibold text-navy">Evolución</h2>
            <p v-if="glucoseDelta !== null" class="text-xs text-mute">
              {{ glucoseDelta > 0 ? "+" : "" }}{{ glucoseDelta }} mg/dL
            </p>
          </div>
          <div
            v-if="glucoseChart.length === 0"
            class="rounded-xl border border-dashed border-line px-4 py-6 text-center"
          >
            <p class="text-sm text-mute">Aún no hay glucosa para graficar.</p>
            <a
              :href="appPath('/glucosa?from=progreso')"
              class="mt-2 inline-block text-sm font-medium text-teal"
              >Registrar glucosa</a
            >
          </div>
          <template v-else>
            <div
              class="flex h-28 items-end justify-between gap-1"
              role="img"
              aria-label="Evolución de la glucosa · 5 últimas mediciones"
            >
              <div
                v-for="(g, i) in glucoseChart"
                :key="g.id"
                class="flex min-w-0 flex-1 flex-col items-center gap-1"
              >
                <span
                  class="text-[9px] font-medium"
                  :class="
                    i === glucoseChart.length - 1 ? 'text-teal' : 'text-navy'
                  "
                  >{{ g.valueMgDl }}</span
                >
                <div class="flex h-16 w-full items-end justify-center">
                  <div
                    class="w-3/5 max-w-7 rounded-t-md"
                    :class="
                      i === glucoseChart.length - 1 ? 'bg-teal' : 'bg-teal/70'
                    "
                    :style="{ height: `${glucoseBarHeight(g.valueMgDl)}%` }"
                  />
                </div>
                <span class="truncate text-[9px] text-mute">{{
                  weightShortLabel(g.date)
                }}</span>
              </div>
            </div>
            <p class="mt-2 text-center text-[11px] text-mute">
              {{
                glucoseChart.length === 1
                  ? "Última medición (mg/dL)"
                  : `Últimas ${glucoseChart.length} mediciones (mg/dL)`
              }}
            </p>
          </template>
        </section>

        <section class="rounded-2xl border border-line bg-white p-4">
          <h2 class="mb-1 text-[15px] font-semibold text-navy">
            Historial de glucosa
          </h2>
          <div
            v-if="glucoseHistory.length === 0"
            class="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center"
          >
            <p class="text-sm text-mute">Aún no hay glucosa guardada.</p>
            <a
              :href="appPath('/glucosa?from=progreso')"
              class="mt-2 inline-block text-sm font-medium text-teal"
              >Registrar glucosa</a
            >
          </div>
          <template v-else>
            <ul class="mt-1 divide-y divide-line">
              <li
                v-for="(g, i) in visibleGlucoseHistory"
                :key="g.id"
                class="flex items-start justify-between gap-3 py-3"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-ink">
                    {{ g.valueMgDl }} mg/dL
                  </p>
                  <p class="text-sm text-mute">
                    {{ momentLabel(g.moment) }} · {{ glucoseLinkLabel(g) }} ·
                    {{ g.time }}
                  </p>
                  <p
                    v-if="glucoseVsPrevious(i) !== null"
                    class="text-[11px] text-mute"
                  >
                    {{ (glucoseVsPrevious(i) ?? 0) > 0 ? "+" : ""
                    }}{{ glucoseVsPrevious(i) }} mg/dL
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <span class="text-sm text-mute">{{ whenLabel(g.date) }}</span>
                  <button
                    type="button"
                    class="text-mute"
                    :aria-label="`Corregir glucosa ${g.valueMgDl}`"
                    @click="editGlucose(g.id)"
                  >
                    <Pencil :size="16" :stroke-width="1.75" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="text-mute"
                    :aria-label="`Eliminar glucosa ${g.valueMgDl}`"
                    @click="removeGlucose(g.id)"
                  >
                    <Trash2 :size="16" :stroke-width="1.75" aria-hidden="true" />
                  </button>
                </div>
              </li>
            </ul>
            <button
              v-if="hasMoreGlucose"
              type="button"
              class="mt-3 min-h-10 w-full rounded-xl border border-line bg-cream text-sm font-medium text-teal"
              @click="loadMoreGlucose"
            >
              Ver más
            </button>
          </template>
        </section>
      </template>
    </main>

    <AppTabBar active="progress" />
  </div>
</template>
