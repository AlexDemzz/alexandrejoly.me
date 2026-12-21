import { defineConfig } from "vitest/config";

import { componentCode } from "./plugins/component-code.ts";
import { writing } from "./plugins/writing.ts";

export default defineConfig({
  plugins: [componentCode(), writing()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
