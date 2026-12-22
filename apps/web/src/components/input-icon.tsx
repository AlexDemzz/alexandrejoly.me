import { KeyboardIcon } from "@phosphor-icons/react";

// The Input mark: a keyboard whose keys go down on row hover.
export const InputIcon = () => (
  <KeyboardIcon
    aria-hidden
    className="ease-settle motion-safe:can-hover:group-hover/item:translate-y-0.5 transition-transform duration-300 motion-safe:group-focus-visible/item:translate-y-0.5"
    size={16}
  />
);
