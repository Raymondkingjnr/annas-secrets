import { defineCliConfig } from "sanity/cli";

// CLI config for the embedded Studio (sanity.config.ts, served at /studio).
// Used by `pnpm typegen` (schema extract + typegen generate).
export default defineCliConfig({
  api: {
    projectId: "9b3y1it8",
    dataset: "production",
  },
});
