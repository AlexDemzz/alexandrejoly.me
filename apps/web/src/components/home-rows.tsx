import { Link } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { COMPONENT_ICONS } from "@/components/component-icons";
import { DitherIcon } from "@/components/dither-icon";
import { FormulaIcon } from "@/components/formula-icon";
import { Formula1Icon } from "@/components/formula1-icon";
import {
  ItemLight,
  ItemLightActions,
  ItemLightContent,
  ItemLightDescription,
  ItemLightMedia,
  ItemLightTitle,
} from "@/components/item-light";
import { LabIcon } from "@/components/lab-icon";
import { LiteralIcon } from "@/components/literal-icon";
import { MediaBackdrop } from "@/components/media-backdrop";
import { RowList, RowListItems, RowListMore } from "@/components/row-list";
import { SkillIcon } from "@/components/skill-icon";
import {
  ASCII_PAGE,
  DITHER_PAGE,
  FORMULA_PAGE,
  FORMULA1_PAGE,
  LITERAL_PAGE,
  PROJECTS,
  SKILLS,
  skillHref,
} from "@/content";
import type { Project } from "@/content";
import { REGISTRY_ITEMS } from "@/lib/registry";
import { isSkillPageName } from "@/skill-pages";

/** Rows in a RowList, with "See more" once there are more than `limit`. */
export const Rows = ({
  limit,
  rows,
}: {
  limit?: number;
  rows: ReactNode[];
}) => (
  <RowList limit={limit}>
    <RowListItems>{rows}</RowListItems>
    {limit !== undefined && rows.length > limit && (
      <RowListMore count={rows.length - limit} />
    )}
  </RowList>
);

interface ExternalRowProps {
  aside?: ReactNode;
  description: string;
  href: string;
  media?: ReactNode;
  title: string;
}

export const ExternalRow = ({
  aside,
  description,
  href,
  media,
  title,
}: ExternalRowProps) => (
  <ItemLight
    // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- ItemLight renders its children into the anchor
    render={<a href={href} rel="noreferrer" target="_blank" />}
  >
    {media}
    <ItemLightContent>
      <ItemLightTitle>{title}</ItemLightTitle>
      <ItemLightDescription>{description}</ItemLightDescription>
    </ItemLightContent>
    {aside === undefined ? null : <ItemLightActions>{aside}</ItemLightActions>}
  </ItemLight>
);

interface PageRowProps {
  description: string;
  media?: ReactNode;
  title: string;
  to: LinkProps["to"];
}

/** A row that opens one of the site's own pages. */
export const PageRow = ({ description, media, title, to }: PageRowProps) => (
  <ItemLight render={(props) => <Link {...props} to={to} />}>
    {media}
    <ItemLightContent>
      <ItemLightTitle>{title}</ItemLightTitle>
      <ItemLightDescription>{description}</ItemLightDescription>
    </ItemLightContent>
  </ItemLight>
);

interface ComponentRowProps {
  description: string;
  media?: ReactNode;
  name: string;
  title: string;
}

export const ComponentRow = ({
  description,
  media,
  name,
  title,
}: ComponentRowProps) => (
  <ItemLight
    render={(props) => (
      <Link {...props} params={{ name }} to="/components/$name" />
    )}
  >
    {media}
    <ItemLightContent>
      <ItemLightTitle>{title}</ItemLightTitle>
      <ItemLightDescription>{description}</ItemLightDescription>
    </ItemLightContent>
  </ItemLight>
);

export const SkillPageRow = ({
  description,
  media,
  name,
}: {
  description: string;
  media?: ReactNode;
  name: string;
}) => (
  <ItemLight
    render={(props) => <Link {...props} params={{ name }} to="/skills/$name" />}
  >
    {media}
    <ItemLightContent>
      <ItemLightTitle>{name}</ItemLightTitle>
      <ItemLightDescription>{description}</ItemLightDescription>
    </ItemLightContent>
  </ItemLight>
);

/** One row per registry item, linking to its docs page. */
export const ComponentRows = ({ limit }: { limit?: number }) => (
  <Rows
    limit={limit}
    rows={REGISTRY_ITEMS.map((component) => {
      const Icon = COMPONENT_ICONS[component.name];
      return (
        <ComponentRow
          description={component.description}
          key={component.name}
          media={
            <ItemLightMedia>
              <Icon />
            </ItemLightMedia>
          }
          name={component.name}
          title={component.title}
        />
      );
    })}
  />
);

/** One row per agent skill: its page here when it has one, else skills.sh. */
export const SkillRows = ({ limit }: { limit?: number }) => (
  <Rows
    limit={limit}
    rows={SKILLS.map((skill) => {
      const media = (
        <ItemLightMedia>
          <SkillIcon />
        </ItemLightMedia>
      );
      return isSkillPageName(skill.name) ? (
        <SkillPageRow
          description={skill.description}
          key={skill.name}
          media={media}
          name={skill.name}
        />
      ) : (
        <ExternalRow
          description={skill.description}
          href={skillHref(skill.name)}
          key={skill.name}
          media={media}
          title={skill.name}
        />
      );
    })}
  />
);

/** One row per lab experiment, newest first. */
export const LabRows = ({ limit }: { limit?: number }) => (
  <Rows
    limit={limit}
    rows={[
      <PageRow
        description={DITHER_PAGE.rowDescription}
        key="dither-wave"
        media={
          <ItemLightMedia>
            <DitherIcon />
          </ItemLightMedia>
        }
        title={DITHER_PAGE.title}
        to="/lab/dither-wave"
      />,
      <PageRow
        description={LITERAL_PAGE.rowDescription}
        key="literal-ui"
        media={
          <ItemLightMedia>
            <LiteralIcon />
          </ItemLightMedia>
        }
        title={LITERAL_PAGE.title}
        to="/lab/literal-ui"
      />,
      <PageRow
        description={FORMULA1_PAGE.rowDescription}
        key="formula-1"
        media={
          <ItemLightMedia>
            <Formula1Icon />
          </ItemLightMedia>
        }
        title={FORMULA1_PAGE.title}
        to="/lab/formula-1"
      />,
      <PageRow
        description={FORMULA_PAGE.rowDescription}
        key="formula-2030"
        media={
          <ItemLightMedia>
            <FormulaIcon />
          </ItemLightMedia>
        }
        title={FORMULA_PAGE.title}
        to="/lab/formula-2030"
      />,
      <PageRow
        description={ASCII_PAGE.rowDescription}
        key="ascii"
        media={
          <ItemLightMedia>
            <LabIcon />
          </ItemLightMedia>
        }
        title={ASCII_PAGE.title}
        to="/lab/ascii"
      />,
    ]}
  />
);

const ProjectMedia = ({
  project: { backdrop, icon: Icon },
}: {
  project: Project;
}) => (
  <ItemLightMedia>
    {backdrop === undefined ? (
      <Icon />
    ) : (
      <>
        <MediaBackdrop src={backdrop} />
        <Icon className="can-hover:group-hover/item:text-white relative group-focus-visible/item:text-white" />
      </>
    )}
  </ItemLightMedia>
);

/** One row per project, newest first, opening its own site. */
export const ProjectRows = ({ limit }: { limit?: number }) => (
  <Rows
    limit={limit}
    rows={PROJECTS.map((project) => (
      <ExternalRow
        aside={project.year}
        description={project.description}
        href={project.href}
        key={project.name}
        media={<ProjectMedia project={project} />}
        title={project.name}
      />
    ))}
  />
);
