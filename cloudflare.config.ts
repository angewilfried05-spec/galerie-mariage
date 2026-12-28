import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "a134848ab1c61a36344a54c0df5f4539",
  worker: defineWorker({
    name: "galerie-mariage",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-28",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv(),
    },
  }),
});
