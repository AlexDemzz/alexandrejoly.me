import { textVariants } from "@portfolio/ui/components/text";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

import { graphSize } from "@/contribution-paths";

export interface ContributionSummary {
  total: number;
  weekCount: number;
}

const numberFormat = new Intl.NumberFormat("en-US");

const loadSkyline = () => import("./contribution-skyline");

/**
 * The cells live in `/contributions.svg`, out of the page's HTML; the SVG masks
 * a box painted in the theme's foreground. The total in the URL refetches the
 * graph once the count moves. On fine-pointer devices only, a lazily imported
 * canvas stands the year up as a skyline under the mouse, so the page's HTML,
 * the touch bundle and Lighthouse never pay for it.
 */
export const ContributionGraph = ({
  contributions: { total, weekCount },
}: {
  contributions: ContributionSummary;
}) => {
  const summary = `${numberFormat.format(total)} contributions in the last year`;
  const { height, width } = graphSize(weekCount);
  const maskUrl = `/contributions.svg?total=${total}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Touchscreens never load or run the skyline chunk.
    if (
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    let cancelled = false;
    let unmount: (() => void) | undefined;

    const load = async () => {
      const { mountSkyline } = await loadSkyline();
      if (cancelled || !containerRef.current || !maskRef.current) {
        return;
      }
      unmount = mountSkyline({
        container: containerRef.current,
        maskLayer: maskRef.current,
        maskUrl,
        weekCount,
      });
    };
    load();

    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [maskUrl, weekCount]);

  return (
    <figure className="@container flex flex-col gap-3">
      {/* The ratio gives the height; where `round()` exists it is rounded up to a
          whole pixel, so the mask image and the canvas that replaces it on hover
          are fitted to the same box and land on the same pixels. */}
      <div
        className="relative aspect-(--graph-ratio) h-[round(up,calc(100cqi*var(--graph-rise)),1px)] w-full select-none"
        ref={containerRef}
        style={
          {
            "--graph-ratio": `${width} / ${height}`,
            "--graph-rise": height / width,
          } as CSSProperties
        }
      >
        <div
          aria-label={`GitHub contribution graph: ${summary}`}
          // The image takes the whole box: with `contain` its height is rounded
          // down to a pixel and its width follows, which leaves the graph a few
          // pixels short of the column.
          // oxlint-disable-next-line shadcn/no-arbitrary-values -- Tailwind has no mask size that fills the box on both axes
          className="bg-muted-foreground size-full mask-(--graph-mask) mask-size-[100%_100%] mask-no-repeat forced-color-adjust-none"
          ref={maskRef}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a masked box reads as one image only through role="img"
          role="img"
          style={{ "--graph-mask": `url(${maskUrl})` } as CSSProperties}
        />
      </div>
      <figcaption className={textVariants({ variant: "faint" })}>
        {summary}
      </figcaption>
    </figure>
  );
};
