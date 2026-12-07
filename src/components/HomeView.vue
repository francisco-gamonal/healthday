<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Plus } from "@lucide/vue";
import AppTabBar from "./AppTabBar.vue";
import {
  formatDayLabel,
  formatWeightDate,
  greetingForHour,
  isMonday,
  parseDateKey,
  todayKey,
} from "../lib/dates";
import { activityLabel, FATIGUE_OPTIONS } from "../lib/activity-labels";
import {
  activitiesForDate,
  latestActivity,
  latestActivityBefore,
} from "../lib/local-activities";
import {
  nextPlanDate,
  planItemsForDate,
  reconcilePlanWithSessions,
} from "../lib/local-plan";
import { getWeightByDate, listRecentWeights } from "../lib/local-weights";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";
import type { ActivitySession, WeightEntry } from "../data/types";

type PlanRow = {
  id: string;
  title: string;
  detail: string;
  status: "hecha" | "pendiente";
};

const dayLabel = formatDayLabel();
const greeting = greetingForHour();
const monday = isMonday();
const glucoseEnabled = ref(false);
const userName = ref("");
const planItems = ref<PlanRow[]>([]);
const sessionCount = ref(0);

const nextPlanLabel = ref("");
const nextPlanItems = ref<PlanRow[]>([]);
const lastSession = ref<ActivitySession | null>(null);
const lastWeight = ref<WeightEntry | null>(null);
const todayWeight = ref<WeightEntry | null>(null);

const doneCount = computed(
  () => planItems.value.filter((p) => p.status === "hecha").length,
);
const planTotal = computed(() => planItems.value.length);
const todayEmpty = computed(
  () => planItems.value.length === 0 && sessionCount.value === 0,
);
const hasNextPlan = computed(() => nextPlanItems.value.length > 0);
const hasRecent = computed(
  () => Boolean(lastSession.value || lastWeight.value),
);

function fatigueLabel(value: string): string {
  return FATIGUE_OPTIONS.find((f) => f.value === value)?.label ?? value;
}

function toPlanRows(
  items: ReturnType<typeof planItemsForDate>,
  sessions: ActivitySession[],
): PlanRow[] {
  return items.map((p) => {
    const session = p.completedSessionId
      ? sessions.find((s) => s.id === p.completedSessionId)
      : undefined;
    let detail: string;
    if (session) {
      detail = `${session.startTime} · ${fatigueLabel(session.fatigue)}`;
    } else if (p.completedSessionId) {
      detail = p.plannedTime ? `${p.plannedTime} · hecha` : "Hecha";
    } else {
      detail = p.plannedTime ? `${p.plannedTime} · planificada` : "planificada";
    }
    return {
      id: p.id,
      title: p.label?.trim() || activityLabel(p.type),
      detail,
      status: p.completedSessionId ? "hecha" : "pendiente",
    };
  });
}

function load() {
  glucoseEnabled.value = localStorage.getItem(STORAGE.glucoseEnabled) === "1";
  userName.value = localStorage.getItem(STORAGE.userName) ?? "";

  const today = todayKey();
  const sessions = activitiesForDate(today);
  reconcilePlanWithSessions(
    today,
    sessions.map((s) => ({ id: s.id, type: s.type })),
  );
  sessionCount.value = sessions.length;
  planItems.value = toPlanRows(planItemsForDate(today), sessions);
  todayWeight.value = getWeightByDate(today);

  nextPlanItems.value = [];
  nextPlanLabel.value = "";

  // Próximo plan solo si hoy no tiene plan ni sesiones
  if (planItems.value.length === 0 && sessionCount.value === 0) {
    const nextDate = nextPlanDate(today);
    if (nextDate) {
      nextPlanLabel.value = formatDayLabel(parseDateKey(nextDate));
      nextPlanItems.value = toPlanRows(
        planItemsForDate(nextDate),
        activitiesForDate(nextDate),
      );
    }
  }

  // Reciente siempre: historial previo (no se oculta al llenar hoy)
  lastSession.value =
    sessionCount.value > 0
      ? latestActivityBefore(today)
      : latestActivity();
  lastWeight.value = listRecentWeights(1)[0] ?? null;
}

onMounted(load);

function go(path: string) {
  window.location.href = appPath(path);
}

function sessionLine(s: ActivitySession): string {
  return `${activityLabel(s.type)} · ${s.startTime}–${s.endTime}`;
}

function weightLine(w: WeightEntry): string {
  const kg = w.kg.toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
  return `${kg} kg · ${formatWeightDate(w.date)}`;
}
</script>

<template>
  <div class="relative min-h-dvh bg-cream pb-24">
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_30%_0%,var(--color-sun-soft)_0%,transparent_60%)]"
      aria-hidden="true"
    />

    <main
      class="relative mx-auto max-w-md px-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
      aria-label="Hoy"
    >
      <header class="mb-5 flex items-start justify-between gap-3">
        <div>
          <p class="text-sm text-mute">{{ dayLabel }}</p>
          <h1 class="text-2xl font-semibold text-navy">
            {{ greeting }}{{ userName ? `, ${userName.split(" ")[0]}` : "" }}
          </h1>
        </div>
        <span
          v-if="monday && planTotal === 0"
          class="shrink-0 rounded-full bg-[#fff3e6] px-2.5 py-1 text-[11px] font-medium text-[#b45309]"
        >
          Lunes · peso
        </span>
        <span
          v-else-if="planTotal > 0"
          class="shrink-0 rounded-full bg-teal-soft px-2.5 py-1 text-[11px] font-medium text-teal"
        >
          {{ doneCount }}/{{ planTotal }} hechas
        </span>
      </header>

      <!-- Acciones rápidas -->
      <section class="mb-4">
        <p class="mb-2 text-xs text-mute">Acciones rápidas</p>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-full border border-line bg-white px-3 py-2 text-sm text-ink"
            @click="go('/actividad?from=home')"
          >
            + Actividad
          </button>
          <button
            type="button"
            class="rounded-full border border-line bg-white px-3 py-2 text-sm text-ink"
            @click="go('/peso?from=home')"
          >
            + Peso
          </button>
          <button
            v-if="glucoseEnabled"
            type="button"
            class="rounded-full border border-line bg-white px-3 py-2 text-sm text-ink"
            @click="go('/glucosa?from=home')"
          >
            + Glucosa
          </button>
        </div>
      </section>

      <!-- Plan de hoy -->
      <section class="mb-4 rounded-2xl border border-line bg-white p-4">
        <h2 class="text-[15px] font-semibold text-navy">Hoy en el plan</h2>

        <div
          v-if="planItems.length === 0"
          class="mt-3 rounded-xl border border-dashed border-line px-4 py-5 text-center"
        >
          <p class="text-sm text-mute">Aún no hay nada planificado para hoy.</p>
          <button
            type="button"
            class="mt-2 text-sm font-medium text-teal"
            @click="go('/plan')"
          >
            Ir al plan semanal
          </button>
        </div>

        <ul v-else class="mt-2 divide-y divide-line">
          <li
            v-for="item in planItems"
            :key="item.id"
            class="flex items-start gap-3 py-3"
          >
            <span
              class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium"
              :class="
                item.status === 'hecha'
                  ? 'bg-teal-soft text-teal'
                  : 'bg-gray-100 text-mute'
              "
            >
              {{ item.status === "hecha" ? "Hecha" : "Pendiente" }}
            </span>
            <div>
              <p class="text-sm font-semibold text-ink">{{ item.title }}</p>
              <p class="text-sm text-mute">{{ item.detail }}</p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Resumen del día -->
      <section class="mb-4 rounded-2xl border border-line bg-white p-4">
        <h2 class="text-[15px] font-semibold text-navy">Resumen del día</h2>
        <div
          v-if="sessionCount === 0"
          class="mt-3 rounded-xl border border-dashed border-line px-4 py-5 text-center"
        >
          <p class="text-sm text-mute">Sin sesiones registradas.</p>
          <p class="mt-1.5 text-sm text-mute">
            Pulsa + para registrar tu primera actividad.
          </p>
        </div>
        <p v-else class="mt-2 text-sm text-mute">
          {{ sessionCount }}
          {{ sessionCount === 1 ? "sesión registrada" : "sesiones registradas" }}
          hoy.
        </p>
      </section>

      <!-- Próximo plan (solo si hoy vacío) -->
      <section
        v-if="todayEmpty && hasNextPlan"
        class="mb-4 rounded-2xl border border-line bg-white p-4"
      >
        <div class="mb-1 flex items-baseline justify-between gap-2">
          <h2 class="text-[15px] font-semibold text-navy">Próximo en el plan</h2>
          <span class="text-sm text-mute">{{ nextPlanLabel }}</span>
        </div>
        <ul class="mt-1 divide-y divide-line">
          <li
            v-for="item in nextPlanItems"
            :key="item.id"
            class="flex items-start gap-3 py-3"
          >
            <span
              class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium"
              :class="
                item.status === 'hecha'
                  ? 'bg-teal-soft text-teal'
                  : 'bg-gray-100 text-mute'
              "
            >
              {{ item.status === "hecha" ? "Hecha" : "Pendiente" }}
            </span>
            <div>
              <p class="text-sm font-semibold text-ink">{{ item.title }}</p>
              <p class="text-sm text-mute">{{ item.detail }}</p>
            </div>
          </li>
        </ul>
        <button
          type="button"
          class="mt-1 text-sm font-medium text-teal"
          @click="go('/plan')"
        >
          Ver plan semanal
        </button>
      </section>

      <!-- Reciente (siempre que haya historial; no depende de hoy vacío) -->
      <section
        v-if="hasRecent"
        class="mb-4 rounded-2xl border border-line bg-white p-4"
      >
        <h2 class="text-[15px] font-semibold text-navy">Reciente</h2>
        <ul class="mt-1 divide-y divide-line">
          <li
            v-if="lastSession"
            class="flex items-start justify-between gap-3 py-3"
          >
            <div>
              <p class="text-sm font-semibold text-ink">Última actividad</p>
              <p class="text-sm text-mute">{{ sessionLine(lastSession) }}</p>
            </div>
            <span class="shrink-0 text-sm text-mute">{{
              formatWeightDate(lastSession.date)
            }}</span>
          </li>
          <li
            v-if="lastWeight"
            class="flex items-start justify-between gap-3 py-3"
          >
            <div>
              <p class="text-sm font-semibold text-ink">Último peso</p>
              <p class="text-sm text-mute">{{ weightLine(lastWeight) }}</p>
            </div>
          </li>
        </ul>
        <button
          type="button"
          class="mt-1 text-sm font-medium text-teal"
          @click="go('/progreso')"
        >
          Ver progreso
        </button>
      </section>

      <section
        v-if="monday"
        class="mb-4 rounded-2xl border border-line bg-white p-4"
      >
        <div class="mb-3 flex items-center justify-between gap-2">
          <h2 class="text-[15px] font-semibold text-navy">Peso semanal</h2>
          <span v-if="!todayWeight" class="text-sm text-mute">Pendiente</span>
        </div>
        <p v-if="todayWeight" class="text-sm font-medium text-navy">
          {{ weightLine(todayWeight) }}
        </p>
        <button
          v-else
          type="button"
          class="min-h-11 w-full rounded-xl border border-line bg-white px-4 text-sm font-medium text-navy"
          @click="go('/peso?from=home')"
        >
          Registrar peso del lunes
        </button>
      </section>
    </main>

    <button
      type="button"
      class="fixed right-5 bottom-20 z-30 flex items-center justify-center rounded-2xl bg-teal text-white"
      style="height: 3.25rem; width: 3.25rem"
      aria-label="Registrar actividad"
      @click="go('/actividad?from=home')"
    >
      <Plus :size="26" :stroke-width="2.25" aria-hidden="true" />
    </button>

    <AppTabBar active="home" />
  </div>
</template>
