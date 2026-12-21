// No React here: plugins/writing.ts reads it at build time to check the
// `<Figure name="…">` tags, and the Markdown twin reads each figure's text.

/** What each figure stands for in the Markdown twin, when its caption is not enough. */
export const FIGURE_TEXT = {
  "claude-code-figma/build": null,
  "claude-code-figma/first-try": null,
  "claude-code-figma/hook": null,
  "claude-code-figma/lint": null,
  "claude-code-figma/panel": null,
  "claude-code-figma/retype": null,
} as const satisfies Record<string, string | null>;

export type FigureName = keyof typeof FIGURE_TEXT;

export const isFigureName = (name: string): name is FigureName =>
  Object.hasOwn(FIGURE_TEXT, name);
