import { createFileRoute } from "@tanstack/react-router";

import { ComponentPreview } from "@/components/docs/component-preview";
import { DocsHeader, DocsSections } from "@/components/docs/docs-sections";
import { TYPEWRITER_CARD } from "@/components/og-card";
import { TYPEWRITER_PAGE } from "@/content";
import { TYPEWRITER_PATH } from "@/lab/experiments";
import { CreditRuns } from "@/lab/lab-page-heading";
import { LiteralPageNav } from "@/lab/lab-sidebar";
import {
  TYPEWRITER_API,
  TYPEWRITER_DEMO,
  TYPEWRITER_EXAMPLES,
} from "@/lab/typewriter/docs";
import { TypewriterSoundScope } from "@/lab/typewriter/sound-chrome";
import { getLabItemCode } from "@/lib/component-code";
import { pageHead } from "@/lib/head";
import { headingIds } from "@/lib/heading-ids";

const ids = headingIds({ api: TYPEWRITER_API, examples: TYPEWRITER_EXAMPLES });
const MainDemo = TYPEWRITER_DEMO.Component;

const TypewriterPage = () => {
  const code = Route.useLoaderData();
  return (
    <div data-lab="typewriter">
      <TypewriterSoundScope>
        <DocsHeader
          description={<CreditRuns runs={TYPEWRITER_PAGE.credit} />}
          nav={<LiteralPageNav />}
          title={TYPEWRITER_PAGE.title}
        />

        <div data-typewriter-desk="">
          <ComponentPreview
            Chrome={TYPEWRITER_DEMO.Chrome}
            code={code.demos[TYPEWRITER_DEMO.file]}
          >
            <MainDemo />
          </ComponentPreview>
        </div>

        <DocsSections
          api={TYPEWRITER_API}
          cli={code.cli}
          demos={code.demos}
          examples={TYPEWRITER_EXAMPLES}
          ids={ids}
          usage={code.usage}
        />
      </TypewriterSoundScope>
    </div>
  );
};

const inputHead = pageHead({
  description: TYPEWRITER_PAGE.description,
  image: {
    alt: `${TYPEWRITER_CARD.title}: ${TYPEWRITER_CARD.description}`,
    path: "og/lab/literal-ui/typewriter.png",
  },
  path: TYPEWRITER_PATH,
  title: TYPEWRITER_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/literal-ui/typewriter")({
  component: TypewriterPage,
  loader: () => getLabItemCode("typewriter"),
  head: () => inputHead,
  staleTime: Number.POSITIVE_INFINITY,
});
