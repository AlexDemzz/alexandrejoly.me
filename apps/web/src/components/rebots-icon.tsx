import { useId } from "react";

// Re:bots' mark, a liquid colon: two drops joined by a neck. On row hover the
// neck thins until it lets go and leaves the colon. The shapes are a mask so
// their overlaps don't darken under a translucent colour.
export const RebotsIcon = ({ className }: { className?: string }) => {
  const maskId = useId();
  return (
    <svg
      aria-hidden
      className={className}
      fill="currentColor"
      height={16}
      viewBox="0 0 32 32"
      width={16}
    >
      <mask id={maskId} maskUnits="userSpaceOnUse">
        <circle className="fill-white" cx={16} cy={6.7} r={5.5} />
        <circle className="fill-white" cx={16} cy={25.3} r={5.5} />
        <path
          className="ease-settle motion-safe:can-hover:group-hover/item:scale-x-0 origin-center fill-white transition-transform duration-400 transform-fill motion-safe:group-focus-visible/item:scale-x-0"
          d="M12.21 10.686A7.333 7.333 0 0 1 12.21 21.314H19.79A7.333 7.333 0 0 1 19.79 10.686Z"
        />
      </mask>
      <rect height={32} mask={`url(#${maskId})`} width={32} />
    </svg>
  );
};
