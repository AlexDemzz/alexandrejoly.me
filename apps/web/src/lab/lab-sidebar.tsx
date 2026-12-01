import { useMatchRoute, Link } from "@tanstack/react-router";

import {
  DocsPageNav,
  DocsSidebar,
  DocsSidebarLink,
} from "@/components/docs/docs-sidebar";
import { HomeBreadcrumb } from "@/components/index-page";
import { LabBreadcrumb, LiteralBreadcrumb } from "@/lab/lab-page-heading";
import { LAB_PAGES } from "@/lab/lab-pages";

const OPEN_MENU = "Open lab menu";

export const LabSidebar = () => {
  const matchRoute = useMatchRoute();

  return (
    <DocsSidebar breadcrumb={<LabBreadcrumb />} label="Lab">
      {LAB_PAGES.map(({ title, to }) => (
        <DocsSidebarLink
          // Fuzzy, so Literal UI stays current on its pieces' pages.
          current={Boolean(matchRoute({ fuzzy: true, to }))}
          key={to}
          link={<Link to={to} />}
        >
          {title}
        </DocsSidebarLink>
      ))}
    </DocsSidebar>
  );
};

/** The header row of `/lab`, the way up being the home. */
export const LabIndexNav = () => (
  <DocsPageNav breadcrumb={<HomeBreadcrumb />} label={OPEN_MENU} />
);

/** The header row of a page right under the Lab. */
export const LabPageNav = () => (
  <DocsPageNav breadcrumb={<LabBreadcrumb />} label={OPEN_MENU} />
);

/** The header row of a Literal UI piece's page. */
export const LiteralPageNav = () => (
  <DocsPageNav breadcrumb={<LiteralBreadcrumb />} label={OPEN_MENU} />
);
