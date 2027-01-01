import { Kbd, KbdGroup } from "@portfolio/ui/components/kbd";
import { TextLink, textLinkVariants } from "@portfolio/ui/components/text";
import { Link } from "@tanstack/react-router";
import { Fragment } from "react";

import { Emphasis } from "@/components/emphasis";
import type { Inline, RichText as RichTextRuns } from "@/lib/rich-text";
import { PRIVACY_PATH } from "@/lib/site";

const InlineRun = ({ run }: { run: Inline }) => {
  if (typeof run === "string") {
    return run;
  }
  if ("emphasis" in run) {
    return <Emphasis>{run.emphasis}</Emphasis>;
  }
  if ("keys" in run) {
    return (
      <KbdGroup>
        {run.keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </KbdGroup>
    );
  }
  if (run.href === PRIVACY_PATH) {
    return (
      <Link className={textLinkVariants()} to={PRIVACY_PATH}>
        {run.text}
      </Link>
    );
  }
  return (
    <TextLink external href={run.href}>
      {run.text}
    </TextLink>
  );
};

export const RichText = ({ runs }: { runs: RichTextRuns }) =>
  runs.map((run) => (
    <Fragment key={JSON.stringify(run)}>
      <InlineRun run={run} />
    </Fragment>
  ));
