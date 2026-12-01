import { Kbd } from "@portfolio/ui/components/kbd";
import { useSidebar } from "@portfolio/ui/components/sidebar";
import { Text } from "@portfolio/ui/components/text";
import { cn } from "@portfolio/ui/lib/utils";
import { useFormatForDisplay } from "@tanstack/react-hotkeys";

import { SIDEBAR_HOTKEY } from "@/components/docs/docs-sidebar";

/**
 * The tip under the wheel's credit. Shown from md with a fine pointer, while
 * the menu is open; the root's hotkeys provider gives the shortcut's label the
 * reader's platform from the server on.
 */
export const HideMenuHint = () => {
  const { open } = useSidebar();
  const formatForDisplay = useFormatForDisplay();

  return (
    <Text className={cn("hidden", open && "md:pointer-fine:block")}>
      Press <Kbd>{formatForDisplay(SIDEBAR_HOTKEY)}</Kbd> to hide the menu and
      enlarge the wheel.
    </Text>
  );
};
