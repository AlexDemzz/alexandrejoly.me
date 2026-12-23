import { CashRegisterIcon } from "@phosphor-icons/react";

// The Drawer mark: a cash register whose keys go down on row hover.
export const DrawerIcon = () => (
  <CashRegisterIcon
    aria-hidden
    className="ease-settle motion-safe:can-hover:group-hover/item:translate-y-0.5 transition-transform duration-300 motion-safe:group-focus-visible/item:translate-y-0.5"
    size={16}
  />
);
