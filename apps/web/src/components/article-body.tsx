import { Code } from "@portfolio/ui/components/code";
import { Section, SectionContent } from "@portfolio/ui/components/section";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowHeader,
} from "@portfolio/ui/components/table";
import { Text, TextLink } from "@portfolio/ui/components/text";
import { cn } from "@portfolio/ui/lib/utils";

import { CodeBlock } from "@/components/docs/code-block";
import { AnchoredSectionTitle } from "@/components/docs/docs-sections";
import { Figure } from "@/components/figure";
import { FileTree } from "@/components/file-tree";
import { PullQuote } from "@/components/pull-quote";
import { withOffsets } from "@/lib/text-offsets";
import type { ArticleBlock, ArticleInline, ArticleSection } from "@/writing";
import { FIGURES } from "@/writing/figures";

const inlineLength = (inline: ArticleInline): number =>
  "value" in inline
    ? inline.value.length
    : inline.children.reduce((sum, child) => sum + inlineLength(child), 0);

const blockText = (inlines: ArticleInline[]): string =>
  inlines
    .map((inline) =>
      "value" in inline ? inline.value : blockText(inline.children)
    )
    .join("");

const Inline = ({ inline }: { inline: ArticleInline }) => {
  const children =
    "children" in inline
      ? withOffsets(inline.children, inlineLength).map(({ offset, part }) => (
          <Inline inline={part} key={offset} />
        ))
      : null;
  switch (inline.kind) {
    case "text": {
      return inline.value;
    }
    case "code": {
      return <Code>{inline.value}</Code>;
    }
    case "strong": {
      return (
        <strong className="text-foreground font-medium">{children}</strong>
      );
    }
    case "emphasis": {
      return <em>{children}</em>;
    }
    case "link": {
      return (
        <TextLink
          external={inline.href.startsWith("https://")}
          href={inline.href}
        >
          {children}
        </TextLink>
      );
    }
    default: {
      return null;
    }
  }
};

const Inlines = ({ inlines }: { inlines: ArticleInline[] }) =>
  withOffsets(inlines, inlineLength).map(({ offset, part }) => (
    <Inline inline={part} key={offset} />
  ));

const rowKey = (row: ArticleInline[][]) => row.map(blockText).join("|");

// Laid out like a skill page's table: the first column names the row.
const ArticleTable = ({
  head,
  rows,
}: {
  head: ArticleInline[][];
  rows: ArticleInline[][][];
}) => (
  <Table>
    <TableHeader>
      <TableRow>
        {head.map((cell, index) => (
          <TableHead
            className={cn(index === 0 && "w-1/3")}
            key={blockText(cell)}
          >
            <Inlines inlines={cell} />
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((row) => {
        const [name = [], ...cells] = row;
        return (
          <TableRow key={rowKey(row)}>
            <TableRowHeader className="[&_code]:whitespace-nowrap">
              <Inlines inlines={name} />
            </TableRowHeader>
            {cells.map((cell) => (
              <TableCell key={blockText(cell)}>
                <Text>
                  <Inlines inlines={cell} />
                </Text>
              </TableCell>
            ))}
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);

const Block = ({ block }: { block: ArticleBlock }) => {
  switch (block.kind) {
    case "paragraph": {
      return (
        <Text>
          <Inlines inlines={block.children} />
        </Text>
      );
    }
    case "quote": {
      return (
        <PullQuote>
          {block.children.map((paragraph) => (
            <p key={blockText(paragraph)}>
              <Inlines inlines={paragraph} />
            </p>
          ))}
        </PullQuote>
      );
    }
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          className={cn(
            "text-muted-foreground marker:text-subtle-foreground flex flex-col gap-2 ps-6 text-pretty",
            block.ordered ? "list-decimal" : "list-disc"
          )}
        >
          {block.items.map((item) => (
            <li className="ps-1" key={blockText(item)}>
              <Inlines inlines={item} />
            </li>
          ))}
        </List>
      );
    }
    case "code": {
      return <CodeBlock code={block.code} />;
    }
    case "table": {
      return <ArticleTable head={block.head} rows={block.rows} />;
    }
    case "tree": {
      return <FileTree root={block.root} />;
    }
    case "figure": {
      const Stage = FIGURES[block.name];
      return (
        <Figure caption={block.caption}>
          <Stage />
        </Figure>
      );
    }
    default: {
      return null;
    }
  }
};

const blockKey = (block: ArticleBlock) => {
  switch (block.kind) {
    case "code": {
      return block.code.code;
    }
    case "figure": {
      return block.name;
    }
    case "list": {
      return block.items.map(blockText).join("\n");
    }
    case "quote": {
      return block.children.map(blockText).join("\n");
    }
    case "table": {
      return [block.head, ...block.rows].map(rowKey).join("\n");
    }
    case "tree": {
      return block.root.name;
    }
    default: {
      return blockText(block.children);
    }
  }
};

/** A run of blocks: an article's lede, or the body of one of its sections. */
export const ArticleBlocks = ({ blocks }: { blocks: ArticleBlock[] }) => (
  <div className="flex flex-col gap-5">
    {blocks.map((block) => (
      <Block block={block} key={blockKey(block)} />
    ))}
  </div>
);

export const ArticleSections = ({
  sections,
}: {
  sections: ArticleSection[];
}) => (
  <>
    {sections.map((section) => (
      <Section key={section.id} variant="stacked">
        <AnchoredSectionTitle id={section.id}>
          {section.title}
        </AnchoredSectionTitle>
        <SectionContent>
          <ArticleBlocks blocks={section.blocks} />
        </SectionContent>
      </Section>
    ))}
  </>
);
