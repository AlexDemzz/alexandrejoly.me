import { detectPlatform } from "@tanstack/react-hotkeys";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

/**
 * The reader's platform, from the request on the server and the browser on the
 * client, so a shortcut's label (⌘B or Ctrl+B) is the same in the server HTML
 * and after hydration.
 */
export const readerPlatform = createIsomorphicFn()
  .server(() => detectPlatform(getRequestHeader("user-agent")))
  .client(() => detectPlatform(navigator.userAgent));
