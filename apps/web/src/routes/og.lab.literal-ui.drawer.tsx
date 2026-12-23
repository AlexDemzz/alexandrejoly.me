import { createFileRoute } from "@tanstack/react-router";

import { DrawerOgCard } from "@/components/og-card";

/** The page screenshotted into `public/og/lab/literal-ui/drawer.png`. */
export const Route = createFileRoute("/og/lab/literal-ui/drawer")({
  component: DrawerOgCard,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
