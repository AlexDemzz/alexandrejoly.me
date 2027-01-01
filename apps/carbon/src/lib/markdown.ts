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
} from "./home-content.ts";
import type { Inline, RichText } from "./rich-text.ts";
import {
  DOWNLOAD_URL,
  GITHUB_URL,
  LICENSE_URL,
  PRIVACY_PATH,
  SITE_NAME,
  absoluteUrl,
} from "./site.ts";

const link = (text: string, href: string) => `[${text}](${absoluteUrl(href)})`;

const inline = (run: Inline) => {
  if (typeof run === "string") {
    return run;
  }
  if ("emphasis" in run) {
    return run.emphasis;
  }
  if ("keys" in run) {
    return run.keys.join("");
  }
  return link(run.text, run.href);
};

const prose = (runs: RichText) => runs.map(inline).join("");

const markdownDocument = (blocks: string[]) => `${blocks.join("\n\n")}\n`;

/** The home page for a client that prefers `text/markdown`. */
export const homeMarkdown = () =>
  markdownDocument([
    `# ${SITE_NAME}`,
    `${SITE_NAME} ${STATEMENT}`,
    [
      `- ${link(DOWNLOAD_LABEL, DOWNLOAD_URL)}`,
      `- ${link("Source code on GitHub", GITHUB_URL)}`,
    ].join("\n"),
    "## How it works",
    ...[STARTS, SPEAKERS, FILES].flatMap(({ body, title }) => [
      `### ${title}`,
      prose(body),
    ]),
    `\`${SAMPLE_FILE_PATH}\`:`,
    `\`\`\`markdown\n${SAMPLE_FILE}\n\`\`\``,
    "## Requirements",
    REQUIREMENTS,
    INSTALL_NOTE,
    "## Privacy",
    `### ${PRIVATE.title}`,
    prose(PRIVATE.body),
    "## FAQ",
    ...FAQ.flatMap(({ answer, question }) => [
      `### ${question}`,
      prose(answer),
    ]),
    "## Links",
    [
      `- ${link("MIT license", LICENSE_URL)}`,
      `- ${link("Privacy", PRIVACY_PATH)}`,
      `- ${link("When to use Carbon", "/llms.txt")}`,
    ].join("\n"),
  ]);

/** The 404 page for a client that prefers `text/markdown`. */
export const notFoundMarkdown = () =>
  markdownDocument([
    "# Page not found",
    "This page doesn’t exist, or it has moved.",
    [
      `- ${link("Carbon’s home page", "/")}`,
      `- ${link("llms.txt", "/llms.txt")}`,
      `- ${link("Sitemap", "/sitemap.xml")}`,
    ].join("\n"),
  ]);
