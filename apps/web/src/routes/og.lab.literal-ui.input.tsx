import { createFileRoute } from "@tanstack/react-router";

import { InputOgCard } from "@/components/og-card";

/** The page screenshotted into `public/og/lab/literal-ui/input.png`. */
export const Route = createFileRoute("/og/lab/literal-ui/input")({
  component: InputOgCard,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
