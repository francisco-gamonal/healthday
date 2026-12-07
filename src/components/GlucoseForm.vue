<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { ArrowLeft } from "@lucide/vue";
import type {
  ActivitySession,
  GlucoseLinkKind,
  GlucoseMoment,
  MealType,
} from "../data/types";
import { activityLabel } from "../lib/activity-labels";
import { formatWeightDate, todayKey } from "../lib/dates";
import {
  GLUCOSE_CONTEXT_LINKS,
  GLUCOSE_MOMENTS,
  MEAL_OPTIONS,
  mealLabel,
} from "../lib/glucose-labels";
import { activitiesForDate } from "../lib/local-activities";
import { getGlucose, saveGlucose } from "../lib/local-glucose";
import {
  backHrefFor,
  backLabelFor,
  resolveBackFrom,
  type BackFrom,
} from "../lib/nav-back";
import { appPath } from "../lib/paths";
import { STORAGE } from "../lib/storage-keys";

const glucoseEnabled = ref(true);
const moment = ref<GlucoseMoment>("antes");
const date = ref(todayKey());
const maxDate = todayKey();
/** Por defecto comida: sirve sin haber registrado actividad física */
const linkKind = ref<Exclude<GlucoseLinkKind, "ninguna">>("comida");
const activitySessionId = ref<string | null>(null);
const mealType = ref<MealType>("desayuno");
const daySessions = ref<ActivitySession[]>([]);
const valueInput = ref("");
const time = ref("07:25");
const backFrom = ref<BackFrom>("home");
const errorMsg = ref("");
const saved = ref(false);
const saving = ref(false);
const savedSummary = ref("");
const editingId = ref<string | null>(null);
const holdLink = ref(false);

const backHref = computed(() => backHrefFor(backFrom.value));
const backLabel = computed(() => backLabelFor(backFrom.value));

/** Antes/Después → hay vínculo (actividad o comida). Puntual → sin vínculo y sin UI. */
const isContextual = computed(() => moment.value !== "puntual");

const hasSessions = computed(() => daySessions.value.length > 0);

const isToday = computed(() => date.value === todayKey());

const activityLinkLabel = computed(() => {
  if (!activitySessionId.value) return null;
  const s = daySessions.value.find((a) => a.id === activitySessionId.value);
  if (!s) return null;
  const dayBit = isToday.value ? "hoy" : formatWeightDate(date.value);
  return `${activityLabel(s.type)} · ${dayBit} ${s.startTime}`;
});

function refreshSessions() {
  daySessions.value = activitiesForDate(date.value);
  if (
    activitySessionId.value &&
    !daySessions.value.some((s) => s.id === activitySessionId.value)
  ) {
    activitySessionId.value = daySessions.value[0]?.id ?? null;
  } else if (!activitySessionId.value && daySessions.value[0]) {
    activitySessionId.value = daySessions.value[0].id;
  }
}

function applyMomentRules(m: GlucoseMoment) {
  if (m === "puntual") {
    // Sin UI de vínculo; al guardar linkKind = ninguna
    return;
  }
  refreshSessions();
  // Por defecto siempre Comida (glucosa sin actividad).
  // Actividad solo si el usuario la elige o llega con ?session=
  if (linkKind.value !== "actividad" && linkKind.value !== "comida") {
    linkKind.value = "comida";
  }
}

watch(date, () => {
  if (date.value > maxDate) date.value = maxDate;
  refreshSessions();
});

watch(moment, (m) => {
  applyMomentRules(m);
  if (holdLink.value) return;
  // Al cambiar a Antes/Después, volver a Comida (flujo sin actividad)
  if (m !== "puntual") {
    linkKind.value = "comida";
  }
});

watch(linkKind, (kind) => {
  if (kind === "actividad") refreshSessions();
});

onMounted(() => {
  glucoseEnabled.value = localStorage.getItem(STORAGE.glucoseEnabled) === "1";
  date.value = todayKey();
  linkKind.value = "comida";

  const now = new Date();
  time.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const params = new URLSearchParams(window.location.search);
  backFrom.value = resolveBackFrom(params);

  const editId = params.get("id");
  if (editId) {
    const entry = getGlucose(editId);
    if (entry) {
      void hydrateGlucose(entry);
      return;
    }
  }

  const m = params.get("moment");
  if (m === "antes" || m === "antes_actividad") moment.value = "antes";
  if (m === "despues" || m === "despues_actividad") moment.value = "despues";
  if (m === "puntual") moment.value = "puntual";

  refreshSessions();
  applyMomentRules(moment.value);

  // Solo forzar Actividad si vienes desde el formulario de actividad (?session=)
  const sid = params.get("session");
  if (sid && daySessions.value.some((s) => s.id === sid)) {
    moment.value = moment.value === "puntual" ? "antes" : moment.value;
    linkKind.value = "actividad";
    activitySessionId.value = sid;
  } else if (moment.value !== "puntual") {
    linkKind.value = "comida";
  }
});

async function hydrateGlucose(
  entry: NonNullable<ReturnType<typeof getGlucose>>,
) {
  holdLink.value = true;
  editingId.value = entry.id;
  date.value = entry.date;
  time.value = entry.time;
  valueInput.value = String(entry.valueMgDl);
  moment.value = entry.moment;
  refreshSessions();
  if (entry.moment !== "puntual") {
    if (entry.linkKind === "actividad") {
      linkKind.value = "actividad";
      activitySessionId.value = entry.activitySessionId;
    } else {
      linkKind.value = "comida";
      if (entry.mealType) mealType.value = entry.mealType;
    }
  }
  await nextTick();
  holdLink.value = false;
}

function close() {
  window.location.href = backHref.value;
}

function parseValue(raw: string): number | null {
  const n = Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(n) || n < 40 || n > 600) return null;
  return Math.round(n);
}

function save() {
  errorMsg.value = "";
  if (!date.value) {
    errorMsg.value = "Elige una fecha.";
    return;
  }
  if (date.value > todayKey()) {
    errorMsg.value = "No puedes registrar glucosa en una fecha futura.";
    return;
  }
  const valueMgDl = parseValue(valueInput.value);
  if (valueMgDl === null) {
    errorMsg.value = "Introduce un valor válido en mg/dL (por ejemplo 108).";
    return;
  }

  let effectiveLink: GlucoseLinkKind = "ninguna";
  if (isContextual.value) {
    effectiveLink = linkKind.value;
    if (effectiveLink === "actividad") {
      if (!hasSessions.value || !activitySessionId.value) {
        errorMsg.value =
          "Para vincular actividad física debes haber registrado una sesión en esa fecha, o elige Comida.";
        return;
      }
    }
    if (effectiveLink === "comida" && !mealType.value) {
      errorMsg.value = "Elige desayuno, almuerzo o cena.";
      return;
    }
  }

  saving.value = true;
  try {
    const entry = saveGlucose({
      id: editingId.value ?? crypto.randomUUID(),
      date: date.value,
      time: time.value,
      valueMgDl,
      moment: moment.value,
      linkKind: effectiveLink,
      activitySessionId:
        effectiveLink === "actividad" ? activitySessionId.value : null,
      mealType: effectiveLink === "comida" ? mealType.value : null,
    });
    const momentLabel =
      GLUCOSE_MOMENTS.find((item) => item.value === entry.moment)?.label ??
      entry.moment;
    const linkBit =
      entry.linkKind === "comida" && entry.mealType
        ? mealLabel(entry.mealType)
        : entry.linkKind === "actividad" && activityLinkLabel.value
          ? activityLinkLabel.value
          : "sin vínculo";
    savedSummary.value = `${entry.valueMgDl} mg/dL · ${momentLabel} · ${linkBit} · ${formatWeightDate(entry.date)} ${entry.time}`;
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
    aria-label="Glucosa"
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
        {{ editingId ? "Corregir glucosa" : "Glucosa" }}
      </h1>
      <span class="w-14" aria-hidden="true" />
    </header>

    <section
      v-if="!glucoseEnabled"
      class="flex flex-1 flex-col items-center justify-center text-center"
    >
      <p class="text-2xl font-semibold text-navy">Glucosa oculta</p>
      <p class="mt-3 max-w-sm text-base text-mute">
        Activaste ocultar glucosa en el onboarding. Puedes volver a mostrarla en
        Ajustes.
      </p>
      <button
        type="button"
        class="mt-8 min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white"
        @click="close"
      >
        {{ backLabel }}
      </button>
      <a :href="appPath('/ajustes')" class="mt-3 text-sm font-medium text-teal">Ir a Ajustes</a>
    </section>

    <section
      v-else-if="saved"
      class="flex flex-1 flex-col items-center justify-center text-center"
    >
      <p class="text-2xl font-semibold text-navy">Glucosa guardada</p>
      <p class="mt-3 text-base text-mute">{{ savedSummary }}</p>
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
      <label class="flex flex-col gap-1.5 text-xs text-mute">
        Fecha
        <input
          v-model="date"
          type="date"
          :max="maxDate"
          class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
          required
        />
        <span class="text-[11px] text-mute">
          Por defecto hoy. Puedes elegir fechas anteriores, no futuras.
        </span>
      </label>

      <div>
        <p class="mb-2 text-xs text-mute">Momento</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Momento">
          <button
            v-for="opt in GLUCOSE_MOMENTS"
            :key="opt.value"
            type="button"
            class="min-h-10 rounded-full border px-3 py-2 text-sm transition-colors"
            :class="
              moment === opt.value
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="moment = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
        <p v-if="moment === 'puntual'" class="mt-2 text-xs text-mute">
          Ejemplo sin actividad: elige <strong class="font-medium text-navy">Puntual</strong>,
          pon valor y hora, y guarda. No pide vínculo.
        </p>
      </div>

      <!-- Solo Antes / Después -->
      <div v-if="isContextual">
        <p class="mb-2 text-xs text-mute">Vinculada a</p>
        <p class="mb-2 text-[11px] text-mute">
          Sin actividad previa usa <strong class="font-medium text-navy">Comida</strong>
          (desayuno, almuerzo o cena).
        </p>
        <div
          class="mb-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Tipo de vínculo"
        >
          <button
            v-for="opt in GLUCOSE_CONTEXT_LINKS"
            :key="opt.value"
            type="button"
            class="min-h-10 rounded-full border px-3 py-2 text-sm transition-colors"
            :class="
              linkKind === opt.value
                ? 'border-teal bg-teal-soft font-medium text-navy'
                : 'border-line bg-white text-ink'
            "
            @click="linkKind = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>

        <!-- Actividad: combobox de sesiones previas -->
        <div v-if="linkKind === 'actividad'">
          <label class="flex flex-col gap-1.5 text-xs text-mute">
            Sesión de actividad
            <select
              v-if="hasSessions"
              v-model="activitySessionId"
              class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            >
              <option
                v-for="s in daySessions"
                :key="s.id"
                :value="s.id"
              >
                {{ activityLabel(s.type) }} · {{ s.startTime }}
              </option>
            </select>
            <div
              v-else
              class="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-mute"
            >
              No hay actividad física ese día. Para registrar glucosa sin
              actividad, pulsa
              <button
                type="button"
                class="font-medium text-teal"
                @click="linkKind = 'comida'"
              >
                Comida
              </button>
              o cambia el momento a
              <button
                type="button"
                class="font-medium text-teal"
                @click="moment = 'puntual'"
              >
                Puntual
              </button>.
              <a :href="appPath('/actividad')" class="mt-2 block font-medium text-teal"
                >Registrar actividad</a
              >
            </div>
          </label>
          <p
            v-if="activityLinkLabel"
            class="mt-2 text-sm font-medium text-navy"
          >
            {{ activityLinkLabel }}
          </p>
        </div>

        <!-- Comida: combobox (no requiere actividad previa) -->
        <div v-else-if="linkKind === 'comida'">
          <label class="flex flex-col gap-1.5 text-xs text-mute">
            Comida
            <select
              v-model="mealType"
              class="min-h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            >
              <option
                v-for="opt in MEAL_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
          </label>
          <p class="mt-1 text-[11px] text-mute">
            No necesitas haber registrado actividad física.
          </p>
        </div>
      </div>

      <div class="flex gap-3">
        <label class="flex flex-1 flex-col gap-1.5 text-xs text-mute">
          Valor (mg/dL)
          <input
            v-model="valueInput"
            type="text"
            inputmode="numeric"
            placeholder="108"
            class="min-h-14 rounded-xl border border-line bg-white px-3 text-center text-2xl font-semibold text-navy placeholder:text-mute/50"
            required
          />
        </label>
        <label class="flex flex-1 flex-col gap-1.5 text-xs text-mute">
          Hora
          <input
            v-model="time"
            type="time"
            class="min-h-14 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            required
          />
        </label>
      </div>

      <p v-if="errorMsg" class="text-sm text-red-700" role="alert">
        {{ errorMsg }}
      </p>

      <div class="mt-auto pt-2">
        <button
          type="submit"
          class="min-h-11 w-full rounded-xl bg-teal px-4 text-sm font-medium text-white disabled:opacity-60"
          :disabled="saving"
        >
          {{
            saving ? "Guardando…" : editingId ? "Guardar cambios" : "Guardar glucosa"
          }}
        </button>
        <p class="mt-3 text-center text-xs text-mute">
          Si desactivas glucosa en Ajustes, esta pantalla desaparece del flujo.
        </p>
      </div>
    </form>
  </main>
</template>
