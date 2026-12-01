/** The mark's columns: the row each cell sits on, then its tone at rest and on hover or focus. */
const COLUMNS = [
  {
    row: 2,
    tone: "opacity-100 can-hover:group-hover/item:opacity-25 group-focus-visible/item:opacity-25",
  },
  {
    row: 0,
    tone: "opacity-100 can-hover:group-hover/item:opacity-45 group-focus-visible/item:opacity-45",
  },
  {
    row: 2,
    tone: "opacity-80 can-hover:group-hover/item:opacity-60 group-focus-visible/item:opacity-60",
  },
  {
    row: 4,
    tone: "opacity-60 can-hover:group-hover/item:opacity-80 group-focus-visible/item:opacity-80",
  },
  {
    row: 2,
    tone: "opacity-45 can-hover:group-hover/item:opacity-100 group-focus-visible/item:opacity-100",
  },
  {
    row: 0,
    tone: "opacity-25 can-hover:group-hover/item:opacity-100 group-focus-visible/item:opacity-100",
  },
] as const;

// The Dither Wave mark: a zigzag of cells fading from solid to faint; on hover or focus the fade runs the other way.
export const DitherIcon = () => (
  <svg
    aria-hidden
    fill="currentColor"
    height={16}
    viewBox="0 0 24 24"
    width={16}
  >
    {COLUMNS.flatMap(({ row, tone }, col) =>
      // Each column is two cells of the ribbon, stacked.
      [0, 1].map((cell) => (
        <rect
          className={`${tone} transition-opacity duration-300 ease-out`}
          height={3}
          key={`${col}-${cell}`}
          rx={0.75}
          width={3}
          x={1.5 + col * 3.6}
          y={5 + row * 1.8 + cell * 3.6}
        />
      ))
    )}
  </svg>
);
