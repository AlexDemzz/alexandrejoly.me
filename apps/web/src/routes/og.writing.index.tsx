import { createFileRoute } from "@tanstack/react-router";

import { WritingOgCard } from "@/components/og-card";

/** The page screenshotted into `public/og/writing.png`. */
export const Route = createFileRoute("/og/writing/")({
  component: WritingOgCard,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
