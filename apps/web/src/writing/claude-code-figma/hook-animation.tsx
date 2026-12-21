import type { ReactNode } from "react";

import { useFigurePlayback } from "@/components/figure";
/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in hook-animation.css, after the stageshow kit */
import type { Act } from "@/stageshow/kit/act";
import { Stage } from "@/stageshow/kit/stage";

import "./hook-animation.css";

// The hook's path: the agent's one line reaches the hook, the hook reads the
// linter file from the skill and sends that on to Figma.

type At = "agent" | "hook" | "figma";

interface Scene {
  active: "none" | "skill" | "figma";
  at: At;
  packet: "none" | "line" | "file";
}

const initial: Scene = { active: "none", at: "agent", packet: "none" };

const poster: Scene = { active: "figma", at: "figma", packet: "file" };

const TRAVEL_MS = 750;

const script = async (a: Act<Scene>) => {
  await a.wait(800);
  a.put({ packet: "line" });
  await a.wait(600);
  a.put({ at: "hook" });
  await a.wait(TRAVEL_MS + 150);
  a.put({ active: "skill" });
  await a.wait(450);
  a.put({ packet: "file" });
  await a.wait(700);
  a.put({ active: "none", at: "figma" });
  await a.wait(TRAVEL_MS + 100);
  a.put({ active: "figma" });
  await a.wait(1800);
  // The file fades out where it landed, then goes back unseen.
  a.put({ active: "none", packet: "none" });
  await a.wait(300);
  a.put({ at: "agent" });
  await a.wait(100);
};

const Node = ({
  active,
  label,
  name,
  sub,
}: {
  active?: boolean;
  label: string;
  name: string;
  sub?: ReactNode;
}) => (
  <section
    className="hk-node"
    data-active={active || undefined}
    data-node={name}
  >
    <span className="hk-label">{label}</span>
    {sub && <span className="hk-sub">{sub}</span>}
  </section>
);

export const HookAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      className="hk"
      compact={{ below: 560, height: 552, width: 356 }}
      height={352}
      initial={initial}
      paused={paused}
      play="loop"
      poster={poster}
      script={script}
      tokens={{ "--ss-font": "var(--font-sans)" }}
      unframed
      width={576}
    >
      {(scene) => (
        <>
          <i className="hk-wire" data-wire="in" />
          <i className="hk-wire" data-wire="out" />
          <i className="hk-wire" data-wire="skill" />
          <Node label="Agent" name="agent" sub="Claude Code" />
          <Node label="Hook" name="hook" />
          <Node active={scene.active === "figma"} label="Figma" name="figma" />
          <Node
            active={scene.active === "skill"}
            label="Skill"
            name="skill"
            sub={
              <>
                lint-components
                <wbr />
                .use_figma.js
              </>
            }
          />
          <div
            className="hk-packet"
            data-at={scene.at}
            data-kind={scene.packet}
            data-shown={scene.packet === "none" ? undefined : ""}
          >
            <span className="hk-chip">lint-components</span>
            <span className="hk-block">
              <i className="hk-bar" />
              <i className="hk-bar" />
              <i className="hk-bar" />
              <i className="hk-bar" />
            </span>
          </div>
        </>
      )}
    </Stage>
  );
};
