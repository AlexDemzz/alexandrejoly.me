/** The card's text, placed as on the 1200×630 original: start edge and baselines in its pixels. */
const CARD_WIDTH = 1200;
const START = 80;
const SIZE = 64;
/** -0.01em: Inter Display's tracking at this size on the original. */
const TRACKING = -0.64;

/** Inter at its display optical size, SemiBold: measured against the original card, line by line. */
export const CARD_FONT = `600 ${SIZE}px "Inter Variable"`;

export interface CardLine {
  baseline: number;
  role: "description" | "title";
  text: string;
}

export interface TextColours {
  description: string;
  title: string;
}

/** Draws the card's lines into a context the size of the card, `width` CSS pixels wide. */
export const drawCardText = (
  ctx: CanvasRenderingContext2D,
  width: number,
  lines: readonly CardLine[],
  colours: TextColours
) => {
  ctx.save();
  ctx.scale(width / CARD_WIDTH, width / CARD_WIDTH);
  ctx.font = `${CARD_FONT}, system-ui, sans-serif`;
  ctx.letterSpacing = `${TRACKING}px`;
  for (const { baseline, role, text } of lines) {
    ctx.fillStyle = colours[role];
    ctx.fillText(text, START, baseline);
  }
  ctx.restore();
};
