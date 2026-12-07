<script setup lang="ts">
import { CalendarDays, ChartNoAxesColumn, Home, Settings } from "@lucide/vue";
import { appPath } from "../lib/paths";

withDefaults(
  defineProps<{
    active?: "home" | "plan" | "progress" | "settings";
  }>(),
  { active: "home" },
);
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
    aria-label="Navegación principal"
  >
    <div class="mx-auto grid max-w-md grid-cols-4">
      <a
        :href="appPath('/home')"
        class="flex flex-col items-center gap-0.5 py-1.5 text-[10px]"
        :class="active === 'home' ? 'font-medium text-teal' : 'text-mute'"
        :aria-current="active === 'home' ? 'page' : undefined"
      >
        <Home
          :size="20"
          :stroke-width="active === 'home' ? 2.25 : 1.75"
          aria-hidden="true"
        />
        Hoy
      </a>
      <a
        :href="appPath('/plan')"
        class="flex flex-col items-center gap-0.5 py-1.5 text-[10px]"
        :class="active === 'plan' ? 'font-medium text-teal' : 'text-mute'"
        :aria-current="active === 'plan' ? 'page' : undefined"
      >
        <CalendarDays
          :size="20"
          :stroke-width="active === 'plan' ? 2.25 : 1.75"
          aria-hidden="true"
        />
        Plan
      </a>
      <a
        :href="appPath('/progreso')"
        class="flex flex-col items-center gap-0.5 py-1.5 text-[10px]"
        :class="active === 'progress' ? 'font-medium text-teal' : 'text-mute'"
        :aria-current="active === 'progress' ? 'page' : undefined"
      >
        <ChartNoAxesColumn
          :size="20"
          :stroke-width="active === 'progress' ? 2.25 : 1.75"
          aria-hidden="true"
        />
        Progreso
      </a>
      <a
        :href="appPath('/ajustes')"
        class="flex flex-col items-center gap-0.5 py-1.5 text-[10px]"
        :class="active === 'settings' ? 'font-medium text-teal' : 'text-mute'"
        :aria-current="active === 'settings' ? 'page' : undefined"
      >
        <Settings
          :size="20"
          :stroke-width="active === 'settings' ? 2.25 : 1.75"
          aria-hidden="true"
        />
        Ajustes
      </a>
    </div>
  </nav>
</template>
