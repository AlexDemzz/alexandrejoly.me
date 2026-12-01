import { createFileRoute } from "@tanstack/react-router";

import { ComponentPreview } from "@/components/docs/component-preview";
import { DocsHeader, DocsSections } from "@/components/docs/docs-sections";
import { RADIO_CARD } from "@/components/og-card";
import { RADIO_PAGE } from "@/content";
import { RADIO_PATH } from "@/lab/experiments";
import { CreditRuns } from "@/lab/lab-page-heading";
import { LiteralPageNav } from "@/lab/lab-sidebar";
import { RADIO_API, RADIO_DEMO, RADIO_EXAMPLES } from "@/lab/radio/docs";
import { RadioSoundScope } from "@/lab/radio/sound-chrome";
import { getLabItemCode } from "@/lib/component-code";
import { pageHead } from "@/lib/head";
import { headingIds } from "@/lib/heading-ids";

const ids = headingIds({ api: RADIO_API, examples: RADIO_EXAMPLES });
const MainDemo = RADIO_DEMO.Component;

const RadioPage = () => {
  const code = Route.useLoaderData();
  return (
    <div data-lab="radio">
      <RadioSoundScope>
        <DocsHeader
          description={<CreditRuns runs={RADIO_PAGE.credit} />}
          nav={<LiteralPageNav />}
          title={RADIO_PAGE.title}
        />

        <div data-radio-shelf="">
          <ComponentPreview
            Chrome={RADIO_DEMO.Chrome}
            code={code.demos[RADIO_DEMO.file]}
          >
            <MainDemo />
          </ComponentPreview>
        </div>

        <DocsSections
          api={RADIO_API}
          cli={code.cli}
          demos={code.demos}
          examples={RADIO_EXAMPLES}
          ids={ids}
          usage={code.usage}
        />
      </RadioSoundScope>
    </div>
  );
};

const radioHead = pageHead({
  description: RADIO_PAGE.description,
  image: {
    alt: `${RADIO_CARD.title}: ${RADIO_CARD.description}`,
    path: "og/lab/literal-ui/radio.png",
  },
  path: RADIO_PATH,
  title: RADIO_PAGE.documentTitle,
  type: "website",
});

export const Route = createFileRoute("/lab/literal-ui/radio")({
  component: RadioPage,
  loader: () => getLabItemCode("radio"),
  head: () => radioHead,
  staleTime: Number.POSITIVE_INFINITY,
});
