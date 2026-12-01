import { createFileRoute } from "@tanstack/react-router";

import { DitherOgCard } from "@/components/og-card";

/** The page screenshotted into `public/og/lab/dither-wave.png`. */
export const Route = createFileRoute("/og/lab/dither-wave")({
  component: DitherOgCard,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
