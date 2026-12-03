import { textVariants } from "@portfolio/ui/components/text";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

import { graphSize } from "@/contribution-paths";

export interface ContributionSummary {
  total: number;
  weekCount: number;
}

const numberFormat = new Intl.NumberFormat("en-US");

const loadMagneticField = () => import("./contribution-magnetic-field");

/**
 * The cells live in `/contributions.svg`, out of the page's HTML; the SVG masks
 * a box painted in the theme's foreground. The total in the URL refetches the
 * graph once the count moves. On fine-pointer devices only, a lazily imported
 * magnetic-field canvas parts cubes on hover and attracts them on press while
 * keeping initial SSR HTML, mobile JS bundle, and Lighthouse impact at zero.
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
    // Strictly gated to fine hover pointers — touchscreens never load or run
    // the magnetic field chunk, keeping mobile bundle & Lighthouse cost at zero.
    if (
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    let cancelled = false;
    let unmount: (() => void) | undefined;

    const load = async () => {
      const { mountMagneticField } = await loadMagneticField();
      if (cancelled || !containerRef.current || !maskRef.current) {
        return;
      }
      unmount = mountMagneticField({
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
    <figure className="flex flex-col gap-3">
      <div
        className="relative aspect-(--graph-ratio) w-full select-none"
        ref={containerRef}
        style={{ "--graph-ratio": `${width} / ${height}` } as CSSProperties}
      >
        <div
          aria-label={`GitHub contribution graph: ${summary}`}
          className="bg-muted-foreground size-full mask-(--graph-mask) mask-contain mask-no-repeat forced-color-adjust-none"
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
