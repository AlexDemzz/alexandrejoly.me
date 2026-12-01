import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@portfolio/ui/components/breadcrumb";
import { Heading } from "@portfolio/ui/components/heading";
import {
  Section,
  SectionContent,
  SectionTitle,
} from "@portfolio/ui/components/section";
import { Text } from "@portfolio/ui/components/text";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SectionStack } from "@/components/section-stack";
import { SiteFooter } from "@/components/site-footer";
import { SITE } from "@/content";
import { EXACT_ACTIVE } from "@/lib/link";

/** The way up from a page right under the home. */
export const HomeBreadcrumb = () => (
  <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem>
        <BreadcrumbLink render={<Link activeOptions={EXACT_ACTIVE} to="/" />}>
          {SITE.name}
        </BreadcrumbLink>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
);

interface IndexPageProps {
  children: ReactNode;
  intro: string;
  listTitle: string;
  /** The way up, for an index that sits under another. Defaults to the home alone. */
  nav?: ReactNode;
  title: string;
}

/** An index's title and intro, then its one titled list, for a page whose layout draws the container. */
export const IndexPageContent = ({
  children,
  intro,
  listTitle,
  nav,
  title,
}: IndexPageProps) => (
  <>
    {/* Not <header>: content extractors drop it, and it holds the page title and intro. */}
    <div className="flex flex-col items-start gap-5 pb-6">
      {nav ?? <HomeBreadcrumb />}
      <div>
        <Heading
          render={({ children: heading, ...props }) => (
            <h1 {...props}>{heading}</h1>
          )}
        >
          {title}
        </Heading>
        <Text>{intro}</Text>
      </div>
    </div>

    <SectionStack>
      <Section spacing="none">
        <SectionTitle>{listTitle}</SectionTitle>
        <SectionContent>{children}</SectionContent>
      </Section>
    </SectionStack>
  </>
);

/** A section's index: its title and intro, then one titled list of its pages. */
export const IndexPage = (props: IndexPageProps) => (
  <main className="max-w-column mx-auto px-6 py-12 sm:py-32 md:py-16">
    <IndexPageContent {...props} />
    <SiteFooter />
  </main>
);
