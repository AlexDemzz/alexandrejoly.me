/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in lint-animation.css, after the stageshow kit */
import { CheckIcon, XIcon } from "@phosphor-icons/react";

import { useFigurePlayback } from "@/components/figure";
import type { Act } from "@/stageshow/kit/act";
import { Roll } from "@/stageshow/kit/motion/Roll";
import { States } from "@/stageshow/kit/motion/States";
import { Stage } from "@/stageshow/kit/stage";
import { Bar, Text } from "@/stageshow/kit/window";

import "./lint-animation.css";

// The linter's auto-fix, after the clip posted on X: the plugin panel beside
// the screen it linted, both whole on the page's ground as in that clip, so
// the stage is unframed. Beats: three issues stand, each tagged on the screen;
// the cursor presses Fix (3); the rows clear one by one as their elements
// settle, the score rolls to 100% and the panel reads All clean over the
// three rules, kept green as the record; then the fixes undo in place, the
// last one first.
//
// Real strings: the panel's name, score, three rules and actions; on the
// screen, its title, the jobber and the two buttons the touch-target rule is
// about. Everything else is bars.

const ISSUES = [
  { detail: "Badge clipped", rule: "STR-CLIP", tone: "error" },
  { detail: "Hard-coded colour", rule: "TOK-COLOR", tone: "error" },
  { detail: "Target under 44\u00A0px", rule: "GL-TOUCH", tone: "warning" },
] as const;

interface Scene {
  clean: boolean;
  /** How many issues the fix has cleared so far. */
  fixed: number;
}

const initial: Scene = { clean: false, fixed: 0 };
const poster: Scene = { clean: true, fixed: ISSUES.length };

const START = { compact: { x: 290, y: 330 }, wide: { x: 300, y: 336 } };

const script = async (a: Act<Scene>) => {
  await a.wait(900);
  a.mark("fix");
  await a.click({ at: "fix", x: 0.8, y: 0.75 });
  for (const fixed of ISSUES.keys()) {
    a.put({ fixed: fixed + 1 });
    // oxlint-disable-next-line no-await-in-loop -- the fixes land one after another
    await a.wait(180);
  }
  await a.wait(220);
  a.put({ clean: true });
  void a.move({ at: "rest", x: 0.5, y: 0.5 });
  await a.wait(3000);
  a.put({ clean: false });
  for (const fixed of [2, 1, 0]) {
    // oxlint-disable-next-line no-await-in-loop -- the fixes undo one after another
    await a.wait(70);
    a.put({ fixed });
  }
  await a.move(START);
  await a.wait(400);
};

const standing = (scene: Scene, index: number) => scene.fixed <= index;

/** A rule's red outline and tag on the element it flags, while it stands. */
const Flag = ({ index, scene }: { index: number; scene: Scene }) => {
  const on = standing(scene, index) || undefined;
  return (
    <>
      <span className="cl-flag" data-on={on} />
      <span className="cl-flag-tag" data-on={on}>
        {ISSUES[index]?.rule}
      </span>
    </>
  );
};

const Panel = ({ scene }: { scene: Scene }) => (
  <section className="cl-panel">
    <div className="cl-head">
      <span className="cl-name">ds-lint</span>
      <XIcon className="cl-close" size={12} weight="bold" />
    </div>
    <div className="cl-score">
      <span className="cl-percent" data-clean={scene.clean || undefined}>
        <Roll>{scene.clean ? "100%" : "82%"}</Roll>
      </span>
      <States
        align="end"
        states={{
          clean: (
            <span className="cl-clean">
              <CheckIcon size={12} weight="bold" />
              All clean
            </span>
          ),
          list: <span />,
        }}
        value={scene.clean ? "clean" : "list"}
      />
    </div>
    <div className="cl-rows">
      {ISSUES.map((issue, index) => (
        <span
          className="cl-row"
          data-fixed={!standing(scene, index) || undefined}
          key={issue.rule}
        >
          <span className="cl-dot" data-tone={issue.tone} />
          <span className="cl-rule">{issue.rule}</span>
          <span className="cl-detail">{issue.detail}</span>
        </span>
      ))}
    </div>
    <div className="cl-foot">
      <span className="cl-actions">
        <span
          className="cl-button"
          data-cursor="pointer"
          data-gone={scene.clean || undefined}
          data-target="fix"
        >
          Fix (3)
        </span>
        <span className="cl-button cl-run">Run</span>
      </span>
    </div>
  </section>
);

const Screen = ({ scene }: { scene: Scene }) => (
  <div className="cl-phone">
    <Text className="cl-title">Home cleaning</Text>
    <div className="cl-card">
      <Bar h={7} r={4} tone={4} w={128} />
      <Bar h={6} r={3} tone={2} w={96} />
      <span className="cl-progress" data-raw={standing(scene, 1) || undefined}>
        <span className="cl-progress-fill" />
        <Flag index={1} scene={scene} />
      </span>
    </div>
    <div className="cl-card">
      <div className="cl-person">
        <span className="cl-who">
          <Text className="cl-jobber">Marie</Text>
          <Bar h={6} r={3} tone={2} w={88} />
        </span>
        <span
          className="cl-avatar"
          data-clipped={standing(scene, 0) || undefined}
        >
          <span className="cl-avatar-face">
            <span className="cl-badge" />
          </span>
          <span className="cl-badge cl-badge-free" />
          <Flag index={0} scene={scene} />
        </span>
      </div>
      <div className="cl-buttons" data-small={standing(scene, 2) || undefined}>
        <span className="cl-app-button">Messaging</span>
        <span className="cl-app-button">Call</span>
        <Flag index={2} scene={scene} />
      </div>
    </div>
    <div className="cl-card">
      <Bar h={7} r={4} tone={4} w={64} />
      <Bar h={6} r={3} tone={2} w={132} />
    </div>
  </div>
);

export const LintAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      paused={paused}
      className="cl"
      compact={{ below: 560, height: 359, width: 358 }}
      cursor={{ at: START }}
      height={360}
      initial={initial}
      play="loop"
      poster={poster}
      script={script}
      unframed
      tokens={{ "--ss-font": "var(--font-sans)" }}
      width={576}
    >
      {(scene, _rect, layout) => (
        <>
          <Panel scene={scene} />
          {layout === "wide" && <Screen scene={scene} />}
          <span className="cl-rest" data-target="rest" />
        </>
      )}
    </Stage>
  );
};
