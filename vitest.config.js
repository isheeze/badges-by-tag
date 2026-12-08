import { defineConfig } from "vitest/config";

// Separate from vite.config.js so the React Router plugin doesn't load during tests.
export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    include: ["app/**/*.test.{js,jsx}", "test/**/*.test.{js,jsx}"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["app/lib/**/*.js"],
      exclude: ["app/lib/**/*.test.js"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 75 },
    },
  },
});
