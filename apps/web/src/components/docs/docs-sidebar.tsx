import { ListIcon } from "@phosphor-icons/react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@portfolio/ui/components/sidebar";
import { textLinkVariants } from "@portfolio/ui/components/text";
import { cn } from "@portfolio/ui/lib/utils";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { ReactElement, ReactNode } from "react";

/** Shows or hides the sidebar; the shortcut is the only control for it on desktop. */
export const SIDEBAR_HOTKEY = "Mod+B";

const SidebarHotkey = () => {
  const { toggleSidebar } = useSidebar();
  useHotkey(SIDEBAR_HOTKEY, () => toggleSidebar(), {
    meta: { name: "Toggle menu" },
  });
  return null;
};

const DocsInset = ({ children }: { children: ReactNode }) => {
  const { open } = useSidebar();

  return (
    <SidebarInset className={cn("min-w-0", open && "md:ms-12")}>
      {children}
    </SidebarInset>
  );
};

/**
 * The docs layout: the sidebar beside the page at the docs measure. Hiding the
 * sidebar keeps the container, and the page takes its whole width.
 */
export const DocsLayout = ({
  children,
  sidebar,
}: {
  children: ReactNode;
  sidebar: ReactNode;
}) => (
  <div className="max-w-column md:max-w-docs mx-auto px-6">
    <SidebarProvider>
      <SidebarHotkey />
      {sidebar}
      <DocsInset>{children}</DocsInset>
    </SidebarProvider>
  </div>
);

/**
 * The sticky sidebar of a section with sibling pages: the breadcrumb on top,
 * then one link per page. On mobile the same list opens in a sheet.
 */
export const DocsSidebar = ({
  breadcrumb,
  children,
  label,
}: {
  breadcrumb: ReactNode;
  children: ReactNode;
  label: string;
}) => {
  const { isMobile, open, setOpenMobile } = useSidebar();

  return (
    // Mobile hydrates as desktop, so the column hides itself below md.
    <Sidebar
      className={cn("sticky top-0 hidden h-svh md:flex", !open && "md:hidden")}
      collapsible="none"
    >
      <SidebarContent>
        <SidebarGroup className="md:mt-4">
          {/* On mobile the page header keeps the breadcrumb beside the trigger. */}
          {isMobile ? (
            <button
              className={textLinkVariants({ className: "self-start" })}
              onClick={() => setOpenMobile(false)}
              type="button"
            >
              Close
            </button>
          ) : (
            <div className="self-start">{breadcrumb}</div>
          )}
          <SidebarGroupContent>
            <SidebarMenu aria-label={label}>{children}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

/** One page in a `DocsSidebar`; following it closes the mobile sheet. */
export const DocsSidebarLink = ({
  children,
  current,
  link,
}: {
  children: ReactNode;
  current: boolean;
  /** The router link to the page. */
  link: ReactElement;
}) => {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={current}
        onClick={() => setOpenMobile(false)}
        render={link}
      >
        {children}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

/**
 * The page header's row: below md the breadcrumb and the button that opens the
 * sidebar; on desktop the breadcrumb alone, while the sidebar is hidden.
 */
export const DocsPageNav = ({
  breadcrumb,
  label,
}: {
  breadcrumb: ReactNode;
  label: string;
}) => {
  const { open } = useSidebar();

  return (
    <div
      className={cn(
        "flex w-full items-center justify-between",
        open && "md:hidden"
      )}
    >
      {breadcrumb}
      <SidebarTrigger className="md:hidden" size="icon">
        <ListIcon aria-hidden />
        <span className="sr-only">{label}</span>
      </SidebarTrigger>
    </div>
  );
};
