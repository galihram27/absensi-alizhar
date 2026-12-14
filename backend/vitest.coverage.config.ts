import { defineConfig } from "vitest/config";

// Mengukur code coverage dari SEMUA test backend sekaligus: unit (tests/) dan API + database (tests/db/).
// Butuh database berisi seed seperti `npm run test:db` (`npm run db:reset` dulu).
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: { NODE_ENV: "test" },
    // Setup hanya memuat .env dan mematikan MODE_DEMO, jadi aman juga untuk test unit.
    setupFiles: ["tests/db/setup.ts"],
    fileParallelism: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // server.ts hanya menyalakan server di port 4000; test memakai app.ts langsung.
      exclude: ["src/server.ts"],
    },
  },
});
