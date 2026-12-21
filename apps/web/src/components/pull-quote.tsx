import type { ReactNode } from "react";

// DESIGN.md › Writing › Pull quotes: one line lifted out of the prose, set as
// the statement, its first paragraph in foreground and the rest muted.
export const PullQuote = ({ children }: { children: ReactNode }) => (
  <blockquote className="border-foreground text-muted-foreground *:first:text-foreground my-4 flex flex-col border-s-2 ps-5 text-xl leading-relaxed text-balance">
    {children}
  </blockquote>
);
