/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in first-try-animation.css, after the stageshow kit */
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { cn } from "@portfolio/ui/lib/utils";
import type { CSSProperties, ReactNode } from "react";

import { useFigurePlayback } from "@/components/figure";
import type { Act } from "@/stageshow/kit/act";
import type { Layout } from "@/stageshow/kit/looks";
import type { Rect } from "@/stageshow/kit/measure";
import { States } from "@/stageshow/kit/motion/States";
import { Phone } from "@/stageshow/kit/phone";
import { Stage } from "@/stageshow/kit/stage";

import "./first-try-animation.css";

// Claude's first try at a screen, then the one it draws today, after the
// image posted on X. Beats: the first try stands; the linter's four findings
// are circled one by one; then the same screen becomes today's in place, each
// finding drawn right and its circle gone. The poster is the four circled,
// the story in one frame.
//
// Real strings: the screen's own copy (it is the product's real screen, as
// published) and the four rule codes.

const FLAGS = ["CMP-LOOKALIKE", "TOK-COLOR", "CMP-DETACH", "GL-TOUCH"] as const;

// Each rule's tag stands outside the phone, level with its circle, on a
// leader this long from the phone's edge.
const LEADER = 16;
const TAG_HEIGHT = 18;
const PHONE_WIDTH: Record<Layout, number> = { compact: 206, wide: 240 };

interface Scene {
  flagged: number;
  today: boolean;
}

const initial: Scene = { flagged: 0, today: false };
const poster: Scene = { flagged: FLAGS.length, today: false };

const script = async (a: Act<Scene>) => {
  await a.wait(900);
  for (const flagged of FLAGS.keys()) {
    a.put({ flagged: flagged + 1 });
    // oxlint-disable-next-line no-await-in-loop -- the findings land one after another
    await a.wait(600);
  }
  await a.wait(1600);
  a.put({ flagged: 0, today: true });
  await a.wait(2600);
  a.put({ today: false });
  await a.wait(900);
};

/** A finding's red ring, hugging the element it flags. */
const Flag = ({
  children,
  className,
  index,
  scene,
}: {
  children: ReactNode;
  className?: string;
  index: number;
  scene: Scene;
}) => (
  <span
    className={cn("ft-flagged", className)}
    data-target={`ft-flag-${index}`}
  >
    {children}
    <span className="ft-ring" data-on={scene.flagged > index || undefined} />
  </span>
);

/** The rules' codes, one column beside the phone, each level with its ring. */
const Tags = ({
  rect,
  scene,
}: {
  rect: (name: string) => Rect;
  scene: Scene;
}) => {
  const phone = rect("ft-phone");
  if (!phone.width) {
    return null;
  }
  const left = phone.x + phone.width + LEADER;
  return FLAGS.map((code, index) => {
    const ring = rect(`ft-flag-${index}`);
    return (
      <span
        className="ft-tag"
        data-on={scene.flagged > index || undefined}
        key={code}
        style={
          {
            "--ft-tag-x": `${left}px`,
            "--ft-tag-y": `${Math.round(ring.y + ring.height / 2 - TAG_HEIGHT / 2)}px`,
          } as CSSProperties
        }
      >
        {code}
      </span>
    );
  });
};

const WEEKS = [
  [28, 29, 30, 1, 2, 3, 4],
  [5, 6, 7, 8, 9, 10, 11],
  [12, 13, 14, 15, 16, 17, 18],
  [19, 20, 21, 22, 23, 24, 25],
  [26, 27, 28, 29, 30, 31, 1],
] as const;

const SLOTS = ["9:00", "9:30", "10:00", "10:30"] as const;

const Screen = ({ scene }: { scene: Scene }) => (
  <div className="ft-screen" data-first={!scene.today || undefined}>
    <span className="ft-back">
      <ArrowLeftIcon size={18} weight="bold" />
    </span>
    <div className="ft-title">Moving the date</div>
    <div className="ft-text">
      You can propose a slot from the known availabilities of your jobber.
    </div>
    <States
      align="start"
      className="ft-banner-states"
      states={{
        first: (
          <Flag className="ft-banner-flag" index={0} scene={scene}>
            <span className="ft-banner ft-banner-copy">
              <b>
                <WarningIcon size={13} weight="fill" /> There’s little time left
                before the mission.
              </b>
              Be careful, your request for a last-minute change may not be
              accepted if you have not discussed it with your jobber beforehand.
            </span>
          </Flag>
        ),
        today: (
          <span className="ft-banner">
            <span className="ft-banner-icon">
              <WarningCircleIcon size={24} weight="fill" />
            </span>
            <span>
              <b>There’s little time left before the mission.</b>
              Be careful, your request for a last-minute change may not be
              accepted if you have not discussed it with your jobber beforehand.
            </span>
          </span>
        ),
      }}
      value={scene.today ? "today" : "first"}
    />
    <div className="ft-label">Date of the service</div>
    <div className="ft-calendar">
      <span className="ft-arrow">
        <ArrowLeftIcon size={14} weight="bold" />
      </span>
      <span className="ft-month">January 2026</span>
      <span className="ft-arrow">
        <ArrowRightIcon size={14} weight="bold" />
      </span>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
        <span className="ft-weekday" key={day}>
          {day}
        </span>
      ))}
      {WEEKS.flatMap((week, row) =>
        week.map((day, column) => {
          const key = `${row}-${column}`;
          const outside = (row === 0 && day > 7) || (row === 4 && day < 7);
          if (day === 20) {
            return (
              <span className="ft-day" key={key}>
                <Flag className="ft-day-flag" index={1} scene={scene}>
                  <span className="ft-selected">20</span>
                </Flag>
              </span>
            );
          }
          return (
            <span
              className="ft-day"
              data-outside={outside || undefined}
              data-today={(row === 1 && day === 7) || undefined}
              key={key}
            >
              {day}
            </span>
          );
        })
      )}
    </div>
    <div className="ft-label">Here are the availabilities of your jobber</div>
    <Flag index={2} scene={scene}>
      <span className="ft-slots">
        {SLOTS.map((slot) => (
          <span
            className="ft-slot"
            data-on={slot === "10:00" || undefined}
            key={slot}
          >
            {slot}
          </span>
        ))}
      </span>
    </Flag>
    <Flag className="ft-more-flag" index={3} scene={scene}>
      <span className="ft-more">See more slots</span>
    </Flag>
    <span className="ft-continue">Continue</span>
  </div>
);

export const FirstTryAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      paused={paused}
      className="ft"
      compact={{ below: 560, height: 481, width: 358 }}
      height={600}
      initial={initial}
      play="loop"
      poster={poster}
      script={script}
      tokens={{ "--ss-font": "var(--font-sans)" }}
      unframed
      width={576}
    >
      {(scene, rect, layout) => (
        // The caption tells the story; the scene is a picture of it.
        <div className="ft-scene">
          <div className="ft-pair">
            <Phone
              className="ft-phone"
              data-target="ft-phone"
              frame="pro"
              width={PHONE_WIDTH[layout]}
            >
              <Screen scene={scene} />
            </Phone>
          </div>
          <Tags rect={rect} scene={scene} />
        </div>
      )}
    </Stage>
  );
};
