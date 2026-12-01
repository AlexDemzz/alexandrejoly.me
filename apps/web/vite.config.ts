import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockCloudflareVitePlugin } from "@varlock/cloudflare-integration";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { clientOnly } from "./plugins/client-only.ts";
import { componentCode } from "./plugins/component-code.ts";
import { noDepthModel } from "./plugins/no-depth-model.ts";
import { skillCode } from "./plugins/skill-code.ts";

export default defineConfig({
  server: {
    port: 3001,
  },
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    // Pre-bundled, img-auto-parallax would skip plugins/no-depth-model.ts.
    exclude: ["img-auto-parallax"],
  },
  plugins: [
    tailwindcss(),
    varlockCloudflareVitePlugin({ viteEnvironment: { name: "ssr" } }),
    clientOnly(),
    noDepthModel(),
    componentCode(),
    skillCode(),
    tanstackStart(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
