import { CaretDownIcon, FileIcon, FolderIcon } from "@phosphor-icons/react";
import { Button } from "@portfolio/ui/components/button";
import {
  CodeBlockFooter,
  CodeBlock as CodeBlockRoot,
} from "@portfolio/ui/components/code-block";
import { cn } from "@portfolio/ui/lib/utils";
import { useId, useState } from "react";

import type { TreeNode } from "@/writing";

const isFolder = (node: TreeNode) =>
  node.name.endsWith("/") || node.children.length > 0;

// From sm up, a folder's entries share a grid, so their notes line up after
// the folder's longest name; below it, a note sits under its name.
const Entries = ({
  className,
  nodes,
}: {
  className?: string;
  nodes: readonly TreeNode[];
}) => (
  <ul
    className={cn(
      "flex flex-col gap-1.5 sm:grid sm:grid-cols-[auto_1fr] sm:gap-x-3",
      className
    )}
  >
    {nodes.map((node) => (
      // oxlint-disable-next-line no-use-before-define -- Entry and Entries recurse into each other
      <Entry key={node.name} node={node} />
    ))}
  </ul>
);

// A folder's entries hang off a guide drawn under its icon.
const Entry = ({ node }: { node: TreeNode }) => {
  const Icon = isFolder(node) ? FolderIcon : FileIcon;
  return (
    <li className="flex flex-col gap-1.5 sm:col-span-full sm:grid sm:grid-cols-subgrid">
      <div className="flex flex-col sm:col-span-full sm:grid sm:grid-cols-subgrid">
        <span className="flex gap-2">
          <Icon
            aria-hidden
            className="text-muted-foreground mt-0.5 shrink-0"
            size={16}
          />
          <span className="text-foreground font-mono">{node.name}</span>
        </span>
        {node.note !== undefined && (
          <span className="text-muted-foreground ps-6 sm:ps-0">
            {node.note}
          </span>
        )}
      </div>
      {node.children.length > 0 && (
        <Entries
          className="border-border ms-2 border-s ps-3 sm:col-span-full"
          nodes={node.children}
        />
      )}
    </li>
  );
};

const countEntries = (node: TreeNode): number =>
  node.children.reduce((count, child) => count + countEntries(child), 1);

/** About as many rows as the collapsed height shows. */
const COLLAPSED_ROWS = 9;

// The code block's mechanics: a long tree shows its first rows with "Show
// more", then scrolls once expanded.
const COLLAPSED = "scroll-fade-y max-h-64 overflow-y-hidden";
const EXPANDED = "scroll-fade-y max-h-96";

/** A folder's files, each with what it holds. */
export const FileTree = ({ root }: { root: TreeNode }) => {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const collapsible = countEntries(root) > COLLAPSED_ROWS;
  let height: string | undefined;
  if (collapsible) {
    height = expanded ? EXPANDED : COLLAPSED;
  }

  return (
    <CodeBlockRoot>
      <div
        className={cn(
          "min-h-0 scrollbar-thin overflow-auto p-3 leading-relaxed outline-none group-has-data-[slot=code-block-footer]/code-block:pb-2",
          height
        )}
        data-slot="code-block-content"
        id={id}
        // A capped tree scrolls, so keyboards need to reach it, as on a code block.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll container takes focus to scroll by keyboard
        tabIndex={collapsible ? 0 : undefined}
      >
        <Entries nodes={[root]} />
      </div>
      {collapsible && (
        <CodeBlockFooter className="justify-center">
          <Button
            aria-controls={id}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            size="xs"
            variant="ghost"
          >
            <CaretDownIcon className="transition-transform in-aria-expanded:rotate-180" />
            {expanded ? "Show less" : "Show more"}
          </Button>
        </CodeBlockFooter>
      )}
    </CodeBlockRoot>
  );
};
