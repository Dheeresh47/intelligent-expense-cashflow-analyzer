import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/globalSetup.js"],
    env: { NODE_ENV: "test", JWT_SECRET: "test-secret-test-secret-test-secret-123" },
    // One shared in-memory mongod; files run one at a time so they don't share data.
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
