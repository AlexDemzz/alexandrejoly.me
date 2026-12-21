/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in panel-animation.css, after the stageshow kit */
import { XIcon } from "@phosphor-icons/react";

import { useFigurePlayback } from "@/components/figure";
import type { Act } from "@/stageshow/kit/act";
import { Roll } from "@/stageshow/kit/motion/Roll";
import { Stage } from "@/stageshow/kit/stage";

import "./panel-animation.css";

// The linter's panel over three screens, after the image posted on X, with
// the score of each screen beside it. Beats: the panel stands with fourteen
// issues, TOK-COLOR open on its two findings; the cursor fixes the first,
// then the second; each finding turns green in place and every count it
// feeds rolls down. Plays once; the poster is both fixed.
//
// Real strings: everything in the panel and the score card, as published.

interface Scene {
  fixed: number;
}

const initial: Scene = { fixed: 0 };
const poster: Scene = { fixed: 2 };

const START = { compact: { x: 320, y: 500 }, wide: { x: 400, y: 494 } };

const script = async (a: Act<Scene>) => {
  await a.wait(900);
  await a.click({ at: "fix-0", x: 0.75, y: 0.7 });
  a.put({ fixed: 1 });
  await a.wait(900);
  await a.click({ at: "fix-1", x: 0.75, y: 0.7 });
  a.put({ fixed: 2 });
  void a.move({ at: "rest", x: 0.5, y: 0.5 });
  await a.wait(2600);
  // The fixes undo in place, the last one first.
  a.put({ fixed: 1 });
  await a.wait(70);
  a.put({ fixed: 0 });
  await a.move(START);
  await a.wait(300);
};

const GROUPS = [
  {
    count: 1,
    detail: "No detached instances",
    rule: "CMP-DETACH",
    tone: "error",
  },
  {
    count: 2,
    detail: "Layer cut by a clipping parent",
    rule: "STR-CLIP",
    tone: "error",
  },
  {
    count: 3,
    detail: "Hand-built copy",
    rule: "CMP-LOOKALIKE",
    tone: "warning",
  },
  {
    count: 2,
    detail: "44 px touch targets",
    rule: "GL-TOUCH",
    tone: "warning",
  },
  {
    count: 1,
    detail: "Action without a link",
    rule: "PRO-CTA",
    tone: "warning",
  },
  { count: 1, detail: "Default layer names", rule: "STR-NAME", tone: "info" },
] as const;

const FINDINGS = [
  {
    message: "Fill #3B82F6 is a hex, not a variable.",
    path: "Job detail › Filters › Chip",
  },
  {
    message: "Text fill #6B7280 is a hex, not a variable.",
    path: "Job detail › About › Body",
  },
] as const;

const SCORES = [
  { score: 64, screen: "Job detail", tone: "low" },
  { score: 81, screen: "Booking" },
  { score: 93, screen: "Messages" },
] as const;

const Panel = ({ scene }: { scene: Scene }) => {
  const issues = 14 - scene.fixed;
  return (
    <section className="pn-panel">
      <div className="pn-head">
        <span className="pn-name">Lint</span>
        <XIcon className="pn-muted pn-close" size={13} weight="bold" />
      </div>
      <div className="pn-score">
        <span className="pn-percent">79%</span>
        <span className="pn-tabs">
          <span data-on="">
            <Roll>{`Issues (${issues})`}</Roll>
          </span>
          <span>Screens (3)</span>
        </span>
      </div>
      <div className="pn-filters">
        <span>
          <i data-tone="error" />
          <Roll>{`Errors (${7 - scene.fixed})`}</Roll>
        </span>
        <span>
          <i data-tone="warning" />
          Warnings (6)
        </span>
        <span>
          <i data-tone="info" />
          Info (1)
        </span>
      </div>
      <div className="pn-group">
        <span className="pn-row">
          <i data-tone="error" />
          <b>TOK-COLOR</b>
          <span className="pn-detail">Colour bound to a variable</span>
          <span className="pn-count">
            <Roll align="end">{String(4 - scene.fixed)}</Roll>
          </span>
        </span>
        {FINDINGS.map((finding, index) => {
          const fixed = scene.fixed > index;
          return (
            <span
              className="pn-finding"
              data-fixed={fixed || undefined}
              key={finding.path}
            >
              <i data-tone={fixed ? "ok" : "error"} />
              <span className="pn-finding-text">
                <span>{finding.message}</span>
                <span className="pn-muted">{finding.path}</span>
              </span>
              <span
                className="pn-button"
                data-cursor="pointer"
                data-target={`fix-${index}`}
              >
                <span className="pn-label" data-on={fixed ? undefined : ""}>
                  Fix
                </span>
                <span className="pn-label" data-on={fixed ? "" : undefined}>
                  Fixed
                </span>
              </span>
            </span>
          );
        })}
      </div>
      {GROUPS.map((group) => (
        <span className="pn-row pn-ruled" key={group.rule}>
          <i data-tone={group.tone} />
          <b>{group.rule}</b>
          <span className="pn-detail">{group.detail}</span>
          <span className="pn-count">{group.count}</span>
        </span>
      ))}
      <div className="pn-foot">
        <span className="pn-actions">
          <span className="pn-button">
            <Roll>{`Fix (${8 - scene.fixed})`}</Roll>
          </span>
          <span className="pn-button pn-run">Run</span>
        </span>
      </div>
    </section>
  );
};

const Scores = () => (
  <section className="pn-scores">
    <span className="pn-scores-head">
      <span>Screen</span>
      <span>Score</span>
    </span>
    {SCORES.map((row) => (
      <span className="pn-scores-row" key={row.screen}>
        <span>{row.screen}</span>
        <b data-tone={"tone" in row ? row.tone : undefined}>{row.score}</b>
      </span>
    ))}
  </section>
);

export const PanelAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      paused={paused}
      className="pn"
      compact={{ below: 560, height: 625, width: 358 }}
      cursor={{ at: START }}
      height={673}
      initial={initial}
      play="loop"
      poster={poster}
      script={script}
      tokens={{ "--ss-font": "var(--font-sans)" }}
      unframed
      width={576}
    >
      {(scene, _rect, layout) => (
        <>
          <div className="pn-subject">
            <Panel scene={scene} />
            {layout === "wide" && <Scores />}
          </div>
          <span className="pn-rest" data-target="rest" />
        </>
      )}
    </Stage>
  );
};
