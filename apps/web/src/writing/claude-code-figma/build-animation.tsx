/* oxlint-disable shadcn/no-unknown-classes -- the scene is styled in build-animation.css, after the stageshow kit */
import { useFigurePlayback } from "@/components/figure";
import type { Act } from "@/stageshow/kit/act";
import { Stage } from "@/stageshow/kit/stage";

import "./build-animation.css";

// A mockup built from one request: the prompt is typed, two screens come
// together block by block on the canvas, each change gets its Dev Mode
// annotation and the first screen's button is linked to the second. The
// request never asks for annotations or links: the skill's definition of
// done does. Each loop starts on the finished run and rebuilds it in place,
// so the last screens stay up until the new ones replace them.

const PROMPT = "Mock up the new booking flow: address, then payment.";

/** Blocks per screen, the frame itself first. */
const BLOCKS = 4;

interface Scene {
  address: number;
  link: boolean;
  notes: number;
  payment: number;
  typed: string;
}

const finished: Scene = {
  address: BLOCKS,
  link: true,
  notes: 2,
  payment: BLOCKS,
  typed: PROMPT,
};

const rebuild = async (a: Act<Scene>, screen: "address" | "payment") => {
  a.put({ [screen]: 0 });
  await a.wait(300);
  for (let shown = 1; shown <= BLOCKS; shown += 1) {
    a.put({ [screen]: shown });
    // oxlint-disable-next-line no-await-in-loop -- the blocks land one after another
    await a.wait(shown === 1 ? 350 : 220);
  }
  await a.wait(250);
};

const script = async (a: Act<Scene>) => {
  await a.wait(3000);
  a.put({ link: false, notes: 0 });
  await a.wait(300);
  a.put({ typed: "" });
  await a.wait(300);
  await a.type("typed", PROMPT, { interval: 18 });
  await a.wait(250);
  await rebuild(a, "address");
  await rebuild(a, "payment");
  a.put({ notes: 1 });
  await a.wait(450);
  a.put({ notes: 2 });
  await a.wait(600);
  a.put({ link: true });
  await a.wait(900);
};

const shown = (count: number, block: number) => count > block || undefined;

const Address = ({ count }: { count: number }) => (
  <section className="bd-frame" data-frame="address" data-on={shown(count, 0)}>
    <i className="bd-block bd-heading" data-on={shown(count, 1)} />
    <span className="bd-block bd-fields" data-on={shown(count, 2)}>
      <i className="bd-field" />
      <i className="bd-field" />
      <i className="bd-field" data-short="" />
    </span>
    <i className="bd-block bd-cta" data-on={shown(count, 3)} />
  </section>
);

const Payment = ({ count }: { count: number }) => (
  <section className="bd-frame" data-frame="payment" data-on={shown(count, 0)}>
    <i className="bd-block bd-heading" data-on={shown(count, 1)} />
    <span className="bd-block bd-cards" data-on={shown(count, 2)}>
      <span className="bd-card" data-picked="">
        <i className="bd-card-mark" />
        <i className="bd-bar" />
      </span>
      <span className="bd-card">
        <i className="bd-card-mark" />
        <i className="bd-bar" data-short="" />
      </span>
    </span>
    <i className="bd-block bd-cta" data-on={shown(count, 3)} />
  </section>
);

const Note = ({
  category,
  name,
  on,
  title,
  children,
}: {
  category: "New" | "Changed";
  children: string;
  name: string;
  on: boolean;
  title: string;
}) => (
  <aside className="bd-note" data-note={name} data-on={on || undefined}>
    <i className="bd-connector" />
    <span className="bd-category" data-category={category}>
      {category}
    </span>
    <b>{title}</b>
    <span className="bd-bullet">{children}</span>
  </aside>
);

// From the Address button's end edge to the Payment frame's start edge, at
// their vertical centres (build-animation.css places both).
const NOODLE = {
  compact: { end: [191, 214], start: [155, 291] },
  wide: { end: [300, 229], start: [264, 313] },
} as const;

const HEAD = { half: 4, length: 6 };

const Noodle = ({ layout, on }: { layout: string; on: boolean }) => {
  const {
    end: [ex, ey],
    start: [sx, sy],
  } = NOODLE[layout === "compact" ? "compact" : "wide"];
  // The stroke stops at the head's base and arrives level with it.
  const bx = ex - HEAD.length;
  const bend = (bx - sx) * 0.6;
  return (
    <svg aria-hidden className="bd-noodle" data-on={on || undefined}>
      <circle cx={sx} cy={sy} r={2.5} />
      <path
        d={`M ${sx} ${sy} C ${sx + bend} ${sy}, ${bx - bend} ${ey}, ${bx} ${ey}`}
        pathLength={1}
      />
      <polygon
        className="bd-arrow"
        points={`${bx},${ey - HEAD.half} ${ex},${ey} ${bx},${ey + HEAD.half}`}
      />
    </svg>
  );
};

// The compact prompt breaks after the colon, so its bar can hug both lines.
const promptText = (text: string, layout: string) =>
  layout === "compact" ? text.replace(": ", ":\n") : text;

export const BuildAnimation = () => {
  const { paused } = useFigurePlayback();
  return (
    <Stage
      className="bd"
      compact={{ below: 560, height: 452, width: 358 }}
      height={394}
      initial={finished}
      paused={paused}
      play="loop"
      script={script}
      tokens={{ "--ss-font": "var(--font-sans)" }}
      unframed
      width={576}
    >
      {(scene, _rect, layout) => (
        <>
          <div className="bd-prompt">
            <span aria-hidden className="bd-glyph">
              ›
            </span>
            <span className="bd-input">
              <span aria-hidden className="bd-sizer">
                {promptText(PROMPT, layout)}
              </span>
              <span>{promptText(scene.typed, layout)}</span>
            </span>
          </div>
          <Address count={scene.address} />
          <Payment count={scene.payment} />
          <Note
            category="New"
            name="address"
            on={scene.notes > 0}
            title="Address step"
          >
            Regular cleaning only
          </Note>
          <Note
            category="Changed"
            name="payment"
            on={scene.notes > 1}
            title="Pay button"
          >
            Was « Next »
          </Note>
          <Noodle layout={layout} on={scene.link} />
        </>
      )}
    </Stage>
  );
};
