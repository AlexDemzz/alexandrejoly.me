import { buttonVariants } from "@portfolio/ui/components/button";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@portfolio/ui/components/code-block";
import { Text } from "@portfolio/ui/components/text";
import { cn } from "@portfolio/ui/lib/utils";
import { createFileRoute } from "@tanstack/react-router";

import { AnchoredSection } from "@/components/anchored-section";
import { Film } from "@/components/film";
import { GitHubIcon } from "@/components/github-icon";
import { LogoMark } from "@/components/logo";
import { RichText } from "@/components/rich-text";
import { SiteFooter } from "@/components/site-footer";
import {
  DOWNLOAD_LABEL,
  FAQ,
  FILES,
  INSTALL_NOTE,
  PRIVATE,
  REQUIREMENTS,
  SAMPLE_FILE,
  SAMPLE_FILE_PATH,
  SPEAKERS,
  STARTS,
  STATEMENT,
} from "@/lib/home-content";
import { homeJsonLd } from "@/lib/json-ld";
import { DOWNLOAD_URL, GITHUB_URL, SITE_NAME, SITE_URL } from "@/lib/site";

// Every claim is backed by Carbon's v1 spec (carbon/.scratch/carbon-v1) and
// its Swift sources; never promise more than they do. Most of the copy is in
// `@/lib/home-content`, shared with the page's Markdown version.
const Home = () => (
  <main className="flex flex-1 flex-col px-6 pt-12 pb-12 sm:pb-24">
    <Header />
    <div className="max-w-breakout mx-auto mt-16 w-full">
      <Film />
    </div>
    <div className="max-w-column mx-auto mt-16 flex w-full flex-col gap-12">
      <AnchoredSection spacing="none" id={STARTS.id} title={STARTS.title}>
        <Text>
          <RichText runs={STARTS.body} />
        </Text>
      </AnchoredSection>
      <AnchoredSection spacing="none" id={SPEAKERS.id} title={SPEAKERS.title}>
        <Text>
          <RichText runs={SPEAKERS.body} />
        </Text>
      </AnchoredSection>
      <AnchoredSection spacing="none" id={FILES.id} title={FILES.title}>
        <Text>
          <RichText runs={FILES.body} />
        </Text>
        <SampleFile />
      </AnchoredSection>
      <AnchoredSection spacing="none" id={PRIVATE.id} title={PRIVATE.title}>
        <Text>
          <RichText runs={PRIVATE.body} />
        </Text>
      </AnchoredSection>
      <Faq />
      <ClosingCall />
    </div>
    <SiteFooter />
  </main>
);

const Header = () => (
  <header className="max-w-column mx-auto flex w-full flex-col">
    <div className="flex items-center justify-between">
      <LogoMark className="text-foreground size-10" />
      <a
        className={buttonVariants({ variant: "outline" })}
        href={GITHUB_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GitHubIcon data-icon="inline-start" />
        GitHub
      </a>
    </div>
    <div className="text-muted-foreground mt-6 text-xl leading-relaxed text-balance">
      <h1 className="text-foreground inline font-medium">{SITE_NAME}</h1>{" "}
      {STATEMENT}
    </div>
    <DownloadButton className="mt-5" />
  </header>
);

const DownloadButton = ({ className }: { className?: string }) => (
  <a
    className={buttonVariants({
      className: cn("w-fit", className),
      size: "lg",
    })}
    href={DOWNLOAD_URL}
  >
    {DOWNLOAD_LABEL}
  </a>
);

const Faq = () => (
  <AnchoredSection spacing="none" id="faq" title="FAQ">
    <div className="flex flex-col">
      {FAQ.map((item) => (
        <details
          className="group border-border border-b py-3.5 first:pt-0 last:border-b-0 last:pb-0"
          key={item.question}
        >
          <summary className="text-foreground flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
            {item.question}
            <span
              aria-hidden="true"
              className="text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <Text className="mt-2">
            <RichText runs={item.answer} />
          </Text>
        </details>
      ))}
    </div>
  </AnchoredSection>
);

const ClosingCall = () => (
  <section className="mt-4 mb-6 flex flex-col">
    <h2 className="text-xl text-balance">
      You take the call. Carbon writes it down.
    </h2>
    <Text className="mt-2">
      Install it once, and every meeting lands in a folder on your Mac.
    </Text>
    <DownloadButton className="mt-6" />
    <div className="mt-6 flex flex-col gap-5">
      <Text>{INSTALL_NOTE}</Text>
      <Text>{REQUIREMENTS}</Text>
    </div>
  </section>
);

const SampleFile = () => (
  <CodeBlock>
    <CodeBlockHeader>
      <CodeBlockTitle>{SAMPLE_FILE_PATH}</CodeBlockTitle>
    </CodeBlockHeader>
    <CodeBlockContent wrap>{SAMPLE_FILE}</CodeBlockContent>
  </CodeBlock>
);

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    links: [{ href: `${SITE_URL}/`, rel: "canonical" }],
    meta: [{ content: `${SITE_URL}/`, property: "og:url" }],
    scripts: [
      { children: JSON.stringify(homeJsonLd), type: "application/ld+json" },
    ],
  }),
});
