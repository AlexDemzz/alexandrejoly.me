import { useId } from "react";

// Sundown Traffic's pixel-art mark: a striped sun over the road, which flares wider
// than the original's so it still reads as a road in one colour. The 20-unit
// viewBox puts each pixel of the art on one CSS pixel of a row logo. On row
// hover the sun goes down behind the road.
export const SundownTrafficIcon = ({ className }: { className?: string }) => {
  const clipId = useId();
  return (
    <svg
      aria-hidden
      className={className}
      fill="currentColor"
      height={16}
      shapeRendering="crispEdges"
      viewBox="-2 -1 20 20"
      width={16}
    >
      <clipPath id={clipId}>
        <rect height={9} width={16} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <path
          className="ease-settle motion-safe:can-hover:group-hover/item:translate-y-1 transition-transform duration-600 motion-safe:group-focus-visible/item:translate-y-1"
          d="M6 1h4v1h2v1h1v2h1v2H2V5h1V3h1V2h2ZM2 8h12v1H2Z"
        />
      </g>
      <path
        d="M5 10h6v1h1v1h1v1h1v1h1v1h1v1H0v-1h1v-1h1v-1h1v-1h1v-1h1ZM7 11v1h2v-1ZM7 14v2h2v-2Z"
        fillRule="evenodd"
      />
    </svg>
  );
};
