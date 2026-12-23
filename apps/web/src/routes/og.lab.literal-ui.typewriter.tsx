import { createFileRoute } from "@tanstack/react-router";

import { TypewriterOgCard } from "@/components/og-card";

/** The page screenshotted into `public/og/lab/literal-ui/typewriter.png`. */
export const Route = createFileRoute("/og/lab/literal-ui/typewriter")({
  component: TypewriterOgCard,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});
