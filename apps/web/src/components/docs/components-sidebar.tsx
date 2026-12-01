import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@portfolio/ui/components/breadcrumb";
import { Link } from "@tanstack/react-router";

import { DocsSidebar, DocsSidebarLink } from "@/components/docs/docs-sidebar";
import { COMPONENTS_PAGE, SITE } from "@/content";
import { EXACT_ACTIVE } from "@/lib/link";
import { REGISTRY_ITEMS } from "@/lib/registry";
import type { RegistryItemName } from "@/lib/registry";

/** The way up from a component page: the home, then Components. */
export const ComponentsBreadcrumb = () => (
  <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem>
        <BreadcrumbLink render={<Link activeOptions={EXACT_ACTIVE} to="/" />}>
          {SITE.name}
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator>/</BreadcrumbSeparator>
      <BreadcrumbItem>
        <BreadcrumbLink
          render={<Link activeOptions={EXACT_ACTIVE} to="/components" />}
        >
          {COMPONENTS_PAGE.title}
        </BreadcrumbLink>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
);

export const ComponentsSidebar = ({
  current,
}: {
  current: RegistryItemName;
}) => (
  <DocsSidebar breadcrumb={<ComponentsBreadcrumb />} label="Components">
    {REGISTRY_ITEMS.map(({ name, title }) => (
      <DocsSidebarLink
        current={name === current}
        key={name}
        link={<Link params={{ name }} to="/components/$name" />}
      >
        {title}
      </DocsSidebarLink>
    ))}
  </DocsSidebar>
);
