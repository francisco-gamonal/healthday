import { registerSW } from "virtual:pwa-register";

registerSW({
  immediate: true,
  onOfflineReady() {
    // Listo para uso offline en siguientes pantallas
  },
});
