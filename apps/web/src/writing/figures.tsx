import type { ComponentType } from "react";

import { BuildAnimation } from "@/writing/claude-code-figma/build-animation";
import { FirstTryAnimation } from "@/writing/claude-code-figma/first-try-animation";
import { HookAnimation } from "@/writing/claude-code-figma/hook-animation";
import { LintAnimation } from "@/writing/claude-code-figma/lint-animation";
import { PanelAnimation } from "@/writing/claude-code-figma/panel-animation";
import { RetypeAnimation } from "@/writing/claude-code-figma/retype-animation";
import type { FigureName } from "@/writing/figure-names";

/** What each `<Figure name="…">` an article places shows. */
export const FIGURES: Record<FigureName, ComponentType> = {
  "claude-code-figma/build": BuildAnimation,
  "claude-code-figma/first-try": FirstTryAnimation,
  "claude-code-figma/hook": HookAnimation,
  "claude-code-figma/lint": LintAnimation,
  "claude-code-figma/panel": PanelAnimation,
  "claude-code-figma/retype": RetypeAnimation,
};
