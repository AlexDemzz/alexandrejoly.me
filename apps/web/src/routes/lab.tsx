import { Outlet, createFileRoute } from "@tanstack/react-router";

import { DocsLayout } from "@/components/docs/docs-sidebar";
import { SiteFooter } from "@/components/site-footer";
import { LabSidebar } from "@/lab/lab-sidebar";

// DESIGN.md › Lab › Layout: every lab page shares the docs layout, the Lab's
// sidebar beside the page at the docs measure.
const LabLayout = () => (
  <DocsLayout sidebar={<LabSidebar />}>
    <div className="py-12 sm:py-32 md:py-16">
      <Outlet />
      <SiteFooter />
    </div>
  </DocsLayout>
);

export const Route = createFileRoute("/lab")({
  component: LabLayout,
});
