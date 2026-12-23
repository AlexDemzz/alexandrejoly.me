import { createFileRoute } from "@tanstack/react-router";

import { ComponentPreview } from "@/components/docs/component-preview";
import { DocsHeader, DocsSections } from "@/components/docs/docs-sections";
import { DRAWER_CARD } from "@/components/og-card";
import { DRAWER_PAGE } from "@/content";
import { DRAWER_API, DRAWER_DEMO, DRAWER_EXAMPLES } from "@/lab/drawer/docs";
import { DrawerSoundScope } from "@/lab/drawer/sound-chrome";
import { DRAWER_PATH } from "@/lab/experiments";
import { CreditRuns } from "@/lab/lab-page-heading";
import { LiteralPageNav } from "@/lab/lab-sidebar";
import { getLabItemCode } from "@/lib/component-code";
import { pageHead } from "@/lib/head";
import { headingIds } from "@/lib/heading-ids";

const ids = headingIds({ api: DRAWER_API, examples: DRAWER_EXAMPLES });
const MainDemo = DRAWER_DEMO.Component;

const DrawerPage = () => {
  const code = Route.useLoaderData();
  return (
    <div data-lab="drawer">
      <DrawerSoundScope>
        <DocsHeader
          description={<CreditRuns runs={DRAWER_PAGE.credit} />}
          nav={<LiteralPageNav />}
          title={DRAWER_PAGE.title}
        />

        <div data-drawer-counter="">
          <ComponentPreview
            Chrome={DRAWER_DEMO.Chrome}
            code={code.demos[DRAWER_DEMO.file]}
          >
            <MainDemo />
          </ComponentPreview>
        </div>

        <DocsSections
          api={DRAWER_API}
          cli={code.cli}
          demos={code.demos}
          examples={DRAWER_EXAMPLES}
          ids={ids}
          usage={code.usage}
        />
      </DrawerSoundScope>
    </div>
  );
};

const drawerHead = pageHead({
  description: DRAWER_PAGE.description,
  image: {
    alt: `${DRAWER_CARD.title}: ${DRAWER_CARD.description}`,
    path: "og/lab/literal-ui/drawer.png",
  },
  path: DRAWER_PATH,
  title: DRAWER_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/literal-ui/drawer")({
  component: DrawerPage,
  loader: () => getLabItemCode("drawer"),
  head: () => drawerHead,
  staleTime: Number.POSITIVE_INFINITY,
});
