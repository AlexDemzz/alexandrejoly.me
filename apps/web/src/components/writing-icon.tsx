// Three lines of text, the last one unfinished. On row hover it runs on to the
// full measure, as if the sentence were being written.
export const WritingIcon = () => (
  <svg
    aria-hidden
    fill="none"
    height={16}
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
    width={16}
  >
    <path d="M5 7H19" />
    <path d="M5 12H19" />
    <path
      className="ease-settle motion-safe:can-hover:group-hover/item:scale-x-100 origin-left scale-x-50 transition-transform duration-500 transform-fill motion-safe:group-focus-visible/item:scale-x-100"
      d="M5 17H19"
    />
  </svg>
);
