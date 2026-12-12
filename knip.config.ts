import type { KnipConfig } from "knip";

// Unused files, exports and dependencies fail the build, like cargo shear in the engine.
const config: KnipConfig = {
  entry: ["src/client/*.ts", "scripts/*.ts", "src/**/*.test.{ts,tsx}"],
  project: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
};

export default config;
