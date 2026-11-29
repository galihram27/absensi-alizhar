import { defineConfig } from "vitest/config";

// Test yang butuh database PostgreSQL berisi data seed (`npm run db:reset` dulu).
export default defineConfig({
  test: {
    include: ["tests/db/**/*.test.ts"],
    environment: "node",
    env: { NODE_ENV: "test" },
    setupFiles: ["tests/db/setup.ts"],
    fileParallelism: false,
  },
});
