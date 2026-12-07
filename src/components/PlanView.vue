<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "@lucide/vue";
import type { ActivityType, PlanItem } from "../data/types";
import AppTabBar from "./AppTabBar.vue";
import { ACTIVITY_OPTIONS, activityLabel } from "../lib/activity-labels";
import {
  formatDayLabel,
  isCurrentWeek,
  parseDateKey,
  shiftWeek,
  todayKey,
  weekDays,
  weekRangeLabel,
  weekdayLetter,
} from "../lib/dates";
import { activitiesForDate } from "../lib/local-activities";
import { appPath } from "../lib/paths";
import {
  deletePlanItem,
  planItemsForDate,
  reconcilePlanWithSessions,
  savePlanItem,
} from "../lib/local-plan";

const weekAnchor = ref(new Date());
const week = ref(weekDays());
const selectedDate = ref(todayKey());
const items = ref<PlanItem[]>([]);
const showForm = ref(false);
/** Conteos de ítems planificados por día (YYYY-MM-DD) en la semana visible */
const plannedByDay = ref<Record<string, number>>({});

const formType = ref<ActivityType>("pesas");
const formTime = ref("07:30");
const formLabel = ref("");

const rangeLabel = computed(() => weekRangeLabel(weekAnchor.value));
const atCurrentWeek = computed(() => isCurrentWeek(weekAnchor.value));
const selectedDayTitle = computed(() =>
  formatDayLabel(parseDateKey(selectedDate.value)),
);

function applyWeek(anchor: Date, preferredDate?: string) {
  weekAnchor.value = anchor;
  week.value = weekDays(anchor);
  const keys = week.value.map((d) => todayKey(d));
  if (preferredDate && keys.includes(preferredDate)) {
    selectedDate.value = preferredDate;
  } else if (isCurrentWeek(anchor)) {
    selectedDate.value = todayKey();
  } else {
    selectedDate.value = keys[0];
  }
  showForm.value = false;
  reload();
}

function prevWeek() {
  applyWeek(shiftWeek(weekAnchor.value, -1));
}

function nextWeek() {
  if (atCurrentWeek.value) return;
  applyWeek(shiftWeek(weekAnchor.value, 1));
}

function refreshWeekBadges() {
  const counts: Record<string, number> = {};
  for (const day of week.value) {
    const key = todayKey(day);
    counts[key] = planItemsForDate(key).length;
  }
  plannedByDay.value = counts;
}

function dayHasPlan(day: Date): boolean {
  return (plannedByDay.value[todayKey(day)] ?? 0) > 0;
}

function reload() {
  const date = selectedDate.value;
  const sessions = activitiesForDate(date);
  reconcilePlanWithSessions(
    date,
    sessions.map((s) => ({ id: s.id, type: s.type })),
  );
  items.value = planItemsForDate(date);
  refreshWeekBadges();
}

function selectDay(key: string) {
  selectedDate.value = key;
  showForm.value = false;
  reload();
}

function openAdd() {
  formType.value = "pesas";
  formTime.value = "07:30";
  formLabel.value = "";
  showForm.value = true;
}

function cancelAdd() {
  showForm.value = false;
}

function save() {
  savePlanItem({
    id: crypto.randomUUID(),
    date: selectedDate.value,
    type: formType.value,
    plannedTime: formTime.value || null,
    label: formLabel.value.trim() || null,
    completedSessionId: null,
  });
  showForm.value = false;
  reload();
}

function remove(id: string) {
  deletePlanItem(id);
  reload();
}

function register(id: string) {
  window.location.href = appPath(`/actividad?plan=${id}&from=plan`);
}

function planItemLine(item: PlanItem): string {
  const place = item.label?.trim();
  const bits = [item.plannedTime, place].filter(Boolean);
  return bits.join(" · ") || activityLabel(item.type);
}

onMounted(() => {
  applyWeek(new Date(), todayKey());
});
</script>

<template>
  <div class="relative min-h-dvh bg-cream pb-24">
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_70%_0%,var(--color-sun-soft)_0%,transparent_55%)]"
      aria-hidden="true"
    />

    <main
      class="relative mx-auto max-w-md px-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
      aria-label="Plan semanal"
    >
      <header class="mb-4">
        <h1 class="text-2xl font-semibold text-navy">Plan semanal</h1>
        <div class="mt-2 flex items-center justify-between gap-2">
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
      </header>

      <!-- Franja de la semana -->
      <section class="mb-4 rounded-2xl border border-line bg-white p-3">
        <div class="grid grid-cols-7 gap-1" role="tablist" aria-label="Días">
          <button
            v-for="day in week"
            :key="todayKey(day)"
            type="button"
            role="tab"
            class="relative flex flex-col items-center rounded-xl px-1 py-2 text-center transition-colors"
            :class="
              selectedDate === todayKey(day)
                ? 'bg-teal-soft text-teal'
                : 'text-mute'
            "
            :aria-selected="selectedDate === todayKey(day)"
            :aria-label="
              dayHasPlan(day)
                ? `${weekdayLetter(day)} ${day.getDate()}, con plan`
                : `${weekdayLetter(day)} ${day.getDate()}`
            "
            @click="selectDay(todayKey(day))"
          >
            <span class="block text-[10px]">{{ weekdayLetter(day) }}</span>
            <strong
              class="mt-0.5 block text-[13px] font-semibold"
              :class="
                selectedDate === todayKey(day) ? 'text-navy' : 'text-ink'
              "
            >
              {{ day.getDate() }}
            </strong>
            <span
              class="mt-1 flex h-2 items-center justify-center"
              aria-hidden="true"
            >
              <span
                v-if="dayHasPlan(day)"
                class="h-1.5 w-1.5 rounded-full bg-teal"
              />
            </span>
          </button>
        </div>
      </section>

      <!-- Detalle del día -->
      <section class="rounded-2xl border border-line bg-white p-4">
        <div class="mb-3 flex items-center justify-between gap-2">
          <h2 class="text-[15px] font-semibold text-navy">
            {{ selectedDayTitle }}
          </h2>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-sm font-medium text-teal"
            @click="openAdd"
          >
            <Plus :size="16" :stroke-width="2.25" aria-hidden="true" />
            Añadir
          </button>
        </div>

        <!-- Formulario añadir -->
        <form
          v-if="showForm"
          class="mb-4 space-y-3 rounded-xl border border-line bg-cream p-3"
          @submit.prevent="save"
        >
          <p class="text-xs font-medium text-navy">Nueva actividad planificada</p>
          <label class="flex flex-col gap-1 text-xs text-mute">
            Tipo
            <select
              v-model="formType"
              class="min-h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            >
              <option
                v-for="opt in ACTIVITY_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
          </label>
          <div class="flex gap-2">
            <label class="flex flex-1 flex-col gap-1 text-xs text-mute">
              Hora
              <input
                v-model="formTime"
                type="time"
                class="min-h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink"
              />
            </label>
            <label class="flex flex-1 flex-col gap-1 text-xs text-mute">
              Lugar / nota
              <input
                v-model="formLabel"
                type="text"
                placeholder="casa, piscina…"
                class="min-h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink"
              />
            </label>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="min-h-10 flex-1 rounded-xl border border-line bg-white text-sm text-mute"
              @click="cancelAdd"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="min-h-10 flex-1 rounded-xl bg-teal text-sm font-medium text-white"
            >
              Guardar
            </button>
          </div>
        </form>

        <div
          v-if="items.length === 0 && !showForm"
          class="rounded-xl border border-dashed border-line px-4 py-6 text-center"
        >
          <p class="text-sm text-mute">
            Nada planificado. Añade qué toca este día.
          </p>
        </div>

        <ul v-else-if="items.length > 0" class="divide-y divide-line">
          <li
            v-for="item in items"
            :key="item.id"
            class="flex items-start gap-3 py-3"
          >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full border border-line bg-cream px-2 py-0.5 text-[11px] font-medium text-navy"
                >
                  {{ activityLabel(item.type) }}
                </span>
                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  :class="
                    item.completedSessionId
                      ? 'bg-teal-soft text-teal'
                      : 'bg-gray-100 text-mute'
                  "
                >
                  {{ item.completedSessionId ? "Hecha" : "Pendiente" }}
                </span>
              </div>
              <p class="mt-1 text-sm font-semibold text-ink">
                {{ planItemLine(item) }}
              </p>
              <button
                v-if="!item.completedSessionId"
                type="button"
                class="mt-1.5 text-sm font-medium text-teal"
                @click="register(item.id)"
              >
                Registrar sesión
              </button>
            </div>
            <button
              type="button"
              class="text-mute"
              :aria-label="`Eliminar ${activityLabel(item.type)}`"
              @click="remove(item.id)"
            >
              <Trash2 :size="16" :stroke-width="1.75" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section>
    </main>

    <AppTabBar active="plan" />
  </div>
</template>
