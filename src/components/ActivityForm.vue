<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  ArrowLeft,
  Dumbbell,
  Footprints,
  PersonStanding,
  Waves,
} from "@lucide/vue";
import type { ActivityType, FatigueLevel } from "../data/types";
import {
  ACTIVITY_OPTIONS,
  FATIGUE_OPTIONS,
  activityLabel,
} from "../lib/activity-labels";
import { todayKey } from "../lib/dates";
import { getActivity, saveActivity } from "../lib/local-activities";
import { getPlanItem, linkSessionToPlan } from "../lib/local-plan";
import {
  backHrefFor,
  backLabelFor,
  resolveBackFrom,
  type BackFrom,
} from "../lib/nav-back";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

type GlucoseChoice = "antes" | "despues" | "omitir";

const type = ref<ActivityType>("pesas");
const date = ref(todayKey());
const maxDate = todayKey();
const startTime = ref("07:30");
const endTime = ref("08:15");
const fatigue = ref<FatigueLevel>("normal");
const notes = ref("");
const glucoseChoice = ref<GlucoseChoice>("omitir");
const glucoseEnabled = ref(false);
const planId = ref<string | null>(null);
const editingId = ref<string | null>(null);
const backFrom = ref<BackFrom>("home");
const errorMsg = ref("");
const saved = ref(false);
const saving = ref(false);

const typeIcons: Record<ActivityType, typeof Dumbbell> = {
  pesas: Dumbbell,
  natacion: Waves,
  padel: PersonStanding,
  carrera: Footprints,
};

const canSave = computed(() => {
  return Boolean(type.value && startTime.value && endTime.value && fatigue.value);
});

const backHref = computed(() => backHrefFor(backFrom.value));
const backLabel = computed(() => backLabelFor(backFrom.value));
const formTitle = computed(() =>
  editingId.value ? "Corregir actividad" : "Nueva actividad",
);

onMounted(() => {
  glucoseEnabled.value = localStorage.getItem(STORAGE.glucoseEnabled) === "1";
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  startTime.value = `${hh}:${mm}`;
  const end = new Date(now.getTime() + 45 * 60 * 1000);
  endTime.value = `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;

  const params = new URLSearchParams(window.location.search);
  backFrom.value = resolveBackFrom(params);

  const editId = params.get("id");
  if (editId) {
    const existing = getActivity(editId);
    if (existing) {
      editingId.value = existing.id;
      type.value = existing.type;
      date.value = existing.date <= maxDate ? existing.date : maxDate;
      startTime.value = existing.startTime;
      endTime.value = existing.endTime;
      fatigue.value = existing.fatigue;
      notes.value = existing.notes ?? "";
    }
  }

  const fromPlan = params.get("plan");
  if (!editingId.value && fromPlan) {
    const item = getPlanItem(fromPlan);
    if (item && !item.completedSessionId) {
      planId.value = item.id;
      type.value = item.type;
      date.value = item.date <= maxDate ? item.date : maxDate;
      if (item.plannedTime) startTime.value = item.plannedTime;
      if (item.label) notes.value = item.label;
    }
  }
});

function close() {
  window.location.href = backHref.value;
}

function save() {
  errorMsg.value = "";
  if (!canSave.value) {
    errorMsg.value = "Completa tipo, horario y cansancio.";
    return;
  }
  if (startTime.value >= endTime.value) {
    errorMsg.value = "La hora de fin debe ser posterior al inicio.";
    return;
  }
  if (!date.value || date.value > maxDate) {
    errorMsg.value = "La fecha no puede ser futura.";
    return;
  }

  saving.value = true;
  try {
    const previous = editingId.value ? getActivity(editingId.value) : null;
    const entry = saveActivity({
      id: editingId.value ?? crypto.randomUUID(),
      type: type.value,
      date: date.value,
      startTime: startTime.value,
      endTime: endTime.value,
      fatigue: fatigue.value,
      notes: notes.value.trim() || null,
      glucoseBeforeId: previous?.glucoseBeforeId ?? null,
      glucoseAfterId: previous?.glucoseAfterId ?? null,
    });
    if (!previous) {
      linkSessionToPlan({
        sessionId: entry.id,
        date: date.value,
        type: type.value,
        planId: planId.value,
      });
    }
    if (
      glucoseEnabled.value &&
      (glucoseChoice.value === "antes" || glucoseChoice.value === "despues")
    ) {
      const from = encodeURIComponent(backFrom.value);
      window.location.href = appPath(
        `/glucosa?moment=${glucoseChoice.value}&session=${entry.id}&from=${from}`,
      );
      return;
    }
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
    aria-label="Nueva actividad"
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
      <h1 class="text-[15px] font-semibold text-navy">{{ formTitle }}</h1>
      <span class="w-14" aria-hidden="true" />
    </header>

    <section
      v-if="saved"
      class="flex flex-1 flex-col items-center justify-center text-center"
    >
      <p class="text-2xl font-semibold text-navy">Sesión guardada</p>
      <p class="mt-3 max-w-sm text-base text-mute">
        {{ activityLabel(type) }} · {{ date }} · {{ startTime }}–{{ endTime }} ·
        {{ FATIGUE_OPTIONS.find((f) => f.value === fatigue)?.label }}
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
      <div>
        <p class="mb-2 text-xs text-mute">Tipo</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Tipo de actividad">
          <button
            v-for="opt in ACTIVITY_OPTIONS"
            :key="opt.value"
            type="button"
            class="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition-colors"
            :class="
              type === opt.value
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="type = opt.value"
          >
            <component
              :is="typeIcons[opt.value]"
              :size="16"
              :stroke-width="1.75"
              aria-hidden="true"
            />
            {{ opt.label }}
          </button>
        </div>
      </div>

      <label class="flex flex-col gap-1.5 text-xs text-mute">
        Fecha
        <input
          v-model="date"
          type="date"
          :max="maxDate"
          class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
          required
        />
      </label>

      <div class="flex gap-3">
        <label class="flex flex-1 flex-col gap-1.5 text-xs text-mute">
          Inicio
          <input
            v-model="startTime"
            type="time"
            class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            required
          />
        </label>
        <label class="flex flex-1 flex-col gap-1.5 text-xs text-mute">
          Fin
          <input
            v-model="endTime"
            type="time"
            class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            required
          />
        </label>
      </div>

      <div>
        <p class="mb-2 text-xs text-mute">Cansancio</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Nivel de cansancio">
          <button
            v-for="opt in FATIGUE_OPTIONS"
            :key="opt.value"
            type="button"
            class="min-h-10 rounded-full border px-3 py-2 text-sm transition-colors"
            :class="
              fatigue === opt.value
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="fatigue = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <label class="flex flex-col gap-1.5 text-xs text-mute">
        Notas (opcional)
        <textarea
          v-model="notes"
          rows="3"
          placeholder="Cómo te sentiste…"
          class="resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-mute/70"
        />
      </label>

      <div
        v-if="glucoseEnabled"
        class="rounded-2xl border border-line bg-white p-4"
      >
        <p class="mb-2 text-sm font-medium text-ink">Glucosa</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Anotar glucosa">
          <button
            v-for="opt in [
              { value: 'antes' as const, label: 'Antes' },
              { value: 'despues' as const, label: 'Después' },
              { value: 'omitir' as const, label: 'Omitir' },
            ]"
            :key="opt.value"
            type="button"
            class="min-h-10 rounded-full border px-3 py-2 text-sm transition-colors"
            :class="
              glucoseChoice === opt.value
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-cream text-ink'
            "
            @click="glucoseChoice = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
        <p
          v-if="glucoseChoice !== 'omitir'"
          class="mt-2 text-xs text-mute"
        >
          Tras guardar, podrás anotar el valor en Glucosa (pantalla siguiente del
          flujo).
        </p>
      </div>

      <p v-if="errorMsg" class="text-sm text-red-700" role="alert">
        {{ errorMsg }}
      </p>

      <div class="mt-auto pt-4">
        <button
          type="submit"
          class="min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white disabled:opacity-60"
          :disabled="saving"
        >
          {{
            saving
              ? "Guardando…"
              : editingId
                ? "Guardar cambios"
                : "Guardar sesión"
          }}
        </button>
      </div>
    </form>
  </main>
</template>
