import { Link } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import { isValidElement } from "react";
import type { ReactNode } from "react";

import { COMPONENT_ICONS } from "@/components/component-icons";
import {
  ItemLight,
  ItemLightContent,
  ItemLightDescription,
  ItemLightMedia,
  ItemLightTitle,
} from "@/components/item-light";
import { MediaBackdrop } from "@/components/media-backdrop";
import { SkillIcon } from "@/components/skill-icon";
import { WritingIcon } from "@/components/writing-icon";
import { PROJECTS, SKILLS, skillHref } from "@/content";
import type { Project } from "@/content";
import { LAB_PAGES } from "@/lab/lab-pages";
import { REGISTRY_ITEMS } from "@/lib/registry";
import { isSkillPageName } from "@/skill-pages";
import { ARTICLES } from "@/writing";

/** A vertical list of rows, optionally capped to its first `limit` items. */
export const Rows = ({
  limit,
  rows,
}: {
  limit?: number;
  rows: ReactNode[];
}) => {
  const visible = limit === undefined ? rows : rows.slice(0, limit);

  return (
    <ul className="flex w-full flex-col">
      {visible.map((row, index) => (
        <li key={isValidElement(row) ? row.key : index}>{row}</li>
      ))}
    </ul>
  );
};

interface ExternalRowProps {
  description: string;
  href: string;
  media?: ReactNode;
  title: string;
}

export const ExternalRow = ({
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
    rows={LAB_PAGES.map(({ description, Icon, title, to }) => (
      <PageRow
        description={description}
        key={to}
        media={
          <ItemLightMedia>
            <Icon />
          </ItemLightMedia>
        }
        title={title}
        to={to}
      />
    ))}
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
        description={project.description}
        href={project.href}
        key={project.name}
        media={<ProjectMedia project={project} />}
        title={project.name}
      />
    ))}
  />
);

/** One row per article, newest first. */
export const WritingRows = ({ limit }: { limit?: number }) => (
  <Rows
    limit={limit}
    rows={ARTICLES.map((article) => (
      <ItemLight
        key={article.slug}
        render={(props) => (
          <Link
            {...props}
            params={{ slug: article.slug }}
            to="/writing/$slug"
          />
        )}
      >
        <ItemLightMedia>
          <WritingIcon />
        </ItemLightMedia>
        <ItemLightContent>
          <ItemLightTitle>{article.title}</ItemLightTitle>
          <ItemLightDescription>{article.rowDescription}</ItemLightDescription>
        </ItemLightContent>
      </ItemLight>
    ))}
  />
);
