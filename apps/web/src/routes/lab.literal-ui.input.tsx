import { createFileRoute } from "@tanstack/react-router";

import { ComponentPreview } from "@/components/docs/component-preview";
import { DocsHeader, DocsSections } from "@/components/docs/docs-sections";
import { INPUT_CARD } from "@/components/og-card";
import { INPUT_PAGE } from "@/content";
import { INPUT_PATH } from "@/lab/experiments";
import { INPUT_API, INPUT_DEMO, INPUT_EXAMPLES } from "@/lab/input/docs";
import { InputSoundScope } from "@/lab/input/sound-chrome";
import { CreditRuns } from "@/lab/lab-page-heading";
import { LiteralPageNav } from "@/lab/lab-sidebar";
import { getLabItemCode } from "@/lib/component-code";
import { pageHead } from "@/lib/head";
import { headingIds } from "@/lib/heading-ids";

const ids = headingIds({ api: INPUT_API, examples: INPUT_EXAMPLES });
const MainDemo = INPUT_DEMO.Component;

const InputPage = () => {
  const code = Route.useLoaderData();
  return (
    <div data-lab="input">
      <InputSoundScope>
        <DocsHeader
          description={<CreditRuns runs={INPUT_PAGE.credit} />}
          nav={<LiteralPageNav />}
          title={INPUT_PAGE.title}
        />

        <div data-input-desk="">
          <ComponentPreview
            Chrome={INPUT_DEMO.Chrome}
            code={code.demos[INPUT_DEMO.file]}
          >
            <MainDemo />
          </ComponentPreview>
        </div>

        <DocsSections
          api={INPUT_API}
          cli={code.cli}
          demos={code.demos}
          examples={INPUT_EXAMPLES}
          ids={ids}
          usage={code.usage}
        />
      </InputSoundScope>
    </div>
  );
};

const inputHead = pageHead({
  description: INPUT_PAGE.description,
  image: {
    alt: `${INPUT_CARD.title}: ${INPUT_CARD.description}`,
    path: "og/lab/literal-ui/input.png",
  },
  path: INPUT_PATH,
  title: INPUT_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/literal-ui/input")({
  component: InputPage,
  loader: () => getLabItemCode("input"),
  head: () => inputHead,
  staleTime: Number.POSITIVE_INFINITY,
});
