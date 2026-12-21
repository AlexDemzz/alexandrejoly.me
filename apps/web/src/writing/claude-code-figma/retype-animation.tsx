import type { CSSProperties } from "react";

import { useFigurePlayback } from "@/components/figure";
/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in retype-animation.css, after the stageshow kit */
import type { Act } from "@/stageshow/kit/act";
import { States } from "@/stageshow/kit/motion/States";
import { Stage } from "@/stageshow/kit/stage";

import "./retype-animation.css";

// The lint call before and after the hook, after the clip posted on X. Beats:
// both start together; Before retypes the linter into Figma token by token,
// Now types one line, the hook swaps in the file and the lint is done in
// seconds; Before keeps typing until it is cut off mid-line.
// The cut holds, then what both added fades out and the scene restarts.
//
// Real strings: the two labels, Before's cut-off, Now's line and its status.
// The code is a stand-in, its lines short enough for the phone layout.

const LINTER_LINES = [
  "use_figma({ code: `",
  "const RULES = {",
  "  'TOK-COLOR': 'error',",
  "  'TOK-TEXT': 'error',",
  "  'CMP-DETACH': 'error',",
  "  'CMP-LOOKALIKE': 'warning',",
  "  'GL-TOUCH': 'warning',",
  "  'STR-CLIP': 'error',",
  "};",
  "function visiblePaints(paints) {",
  "  if (!Array.isArray(paints)) return [];",
  "  return paints.filter((p) => p.visible);",
  "}",
  "function toHex({ r, g, b }) {",
  "  const h = (n) => Math.round(n * 255)",
  "    .toString(16).padStart(2, '0');",
  "  return '#' + h(r) + h(g) + h(b);",
  "}",
  "function checkColorTokens(ctx, node) {",
  "  const bound = node.boundVariables ?? {};",
  "  for (const p of visiblePaints(node.fills)) {",
  "    if (p.type !== 'SOLID') continue;",
  "    if (bound.fills) continue;",
  "    report(ctx, 'TOK-COLOR', node);",
  "  }",
  "}",
  "function checkClipped(ctx, node) {",
  "  let clip = parentOf(ctx, node);",
  "  while (clip && !clip.clipsContent) {",
  "    clip = parentOf(ctx, clip);",
  "  }",
  "  if (!clip || contains(clip, node)) return;",
  "  recordCut(ctx, clip, node.name);",
  "}",
  "async function checkTouch(ctx, node) {",
  "  const taps = await wiredTaps(ctx, node);",
  "  if (!taps.length) return;",
  "  const { width, height } = node;",
  "  if (Math.min(width, height) >= 44) return;",
  "  report(ctx, 'GL-TOUCH', node);",
  "}",
  "async function lintPage(pa",
];

/** Each line with the offset it starts at in the typed stream. */
const LINES = LINTER_LINES.map((text, id) => ({
  id,
  start: LINTER_LINES.slice(0, id).join("\n").length + (id > 0 ? 1 : 0),
  text,
}));
const LINTER_LENGTH = LINTER_LINES.join("\n").length;

const ONE_LINE =
  '// figma-design:lint-components {"PAGE_ID":"0:1","TARGET_IDS":["12:34"]}';

const STEPS = 90;
const STEP_MS = 95;

interface Scene {
  clearing: boolean;
  line: string;
  now: "typing" | "running" | "done";
  step: number;
}

const initial: Scene = { clearing: false, line: "", now: "typing", step: 0 };
const poster: Scene = {
  clearing: false,
  line: ONE_LINE,
  now: "done",
  step: STEPS,
};

const script = async (a: Act<Scene>) => {
  await a.wait(500);
  const before = (async () => {
    for (let step = 1; step <= STEPS; step += 1) {
      a.put({ step });
      // oxlint-disable-next-line no-await-in-loop -- one keystroke burst after another
      await a.wait(STEP_MS);
    }
  })();
  await a.wait(300);
  await a.type("line", ONE_LINE, { interval: 22 });
  a.put({ now: "running" });
  await a.wait(1100);
  a.put({ now: "done" });
  await before;
  await a.wait(2400);
  a.put({ clearing: true });
  await a.wait(350);
  a.put({ ...initial, clearing: true });
  await a.wait(50);
  a.put(initial);
  await a.wait(100);
};

const Caret = () => <span className="rt-caret" data-snap />;

const Before = ({ scene }: { scene: Scene }) => {
  const typed = Math.round((scene.step / STEPS) * LINTER_LENGTH);
  const cut = scene.step >= STEPS;
  const current = LINES.findLast((line) => line.start <= typed) ?? LINES[0];
  return (
    <section
      className="rt-part rt-before"
      data-cut={(cut && !scene.clearing) || undefined}
    >
      <div className="rt-head">
        <span className="rt-label">Before</span>
        <States
          align="end"
          className="rt-out"
          states={{
            cut: (
              <span className="rt-pill" data-tone="danger">
                <i className="rt-dot" />
                Cut off halfway
              </span>
            ),
            running: <span />,
          }}
          value={cut ? "cut" : "running"}
        />
      </div>
      <div className="rt-code" data-crop>
        <div
          className="rt-scroll"
          style={
            {
              "--rt-lines": current.id + 1,
            } as CSSProperties
          }
        >
          {LINES.slice(0, current.id + 1).map((line) => (
            <span
              className="rt-code-line"
              data-typing={line === current || undefined}
              key={line.id}
            >
              {line.text.slice(0, Math.max(0, typed - line.start))}
              {line === current && !cut && <Caret />}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

const Now = ({ scene }: { scene: Scene }) => (
  <section className="rt-part rt-now">
    <div className="rt-head">
      <span className="rt-label">Now</span>
      <States
        align="end"
        className="rt-out"
        states={{
          done: (
            <span className="rt-pill" data-tone="ok">
              <i className="rt-dot" />
              Lint done in 5.8 s
            </span>
          ),
          running: <span className="rt-pill">Running linter…</span>,
          typing: <span />,
        }}
        value={scene.now}
      />
    </div>
    <p className="rt-line rt-out">
      <span data-typing>{scene.line}</span>
      {scene.now === "typing" && <Caret />}
    </p>
  </section>
);

export const RetypeAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      paused={paused}
      className="rt"
      compact={{ below: 560, height: 352, width: 358 }}
      height={382}
      initial={initial}
      play="loop"
      poster={poster}
      script={script}
      tokens={{ "--ss-font": "var(--font-sans)" }}
      unframed
      width={576}
    >
      {(scene) => (
        <div className="rt-card" data-clearing={scene.clearing || undefined}>
          <Before scene={scene} />
          <Now scene={scene} />
        </div>
      )}
    </Stage>
  );
};
