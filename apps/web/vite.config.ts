import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockCloudflareVitePlugin } from "@varlock/cloudflare-integration";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { clientOnly } from "./plugins/client-only.ts";
import { componentCode } from "./plugins/component-code.ts";
import { skillCode } from "./plugins/skill-code.ts";
import { writing } from "./plugins/writing.ts";

export default defineConfig({
  server: {
    port: 3001,
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    varlockCloudflareVitePlugin({ viteEnvironment: { name: "ssr" } }),
    clientOnly(),
    componentCode(),
    skillCode(),
    writing(),
    tanstackStart(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
