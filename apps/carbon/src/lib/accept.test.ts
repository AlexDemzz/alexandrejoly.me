import assert from "node:assert/strict";
import { test } from "node:test";

import { prefersMarkdown } from "./accept.ts";

const BROWSER_ACCEPT =
  "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8";

const CASES: [accept: string | null, expected: boolean][] = [
  [null, false],
  ["", false],
  ["*/*", false],
  ["text/*", false],
  [BROWSER_ACCEPT, false],
  ["text/markdown", true],
  ["Text/Markdown; charset=utf-8", true],
  ["text/html, text/markdown", true],
  ["text/markdown;q=0.5, text/html", false],
  ["text/html;q=0.5, text/markdown", true],
  ["text/markdown;q=0.9, */*;q=0.1", true],
  ["text/markdown;q=0.5, */*", false],
  ["text/html;q=0, */*", true],
  ["text/markdown;q=0", false],
  ["text/*, text/markdown;q=0", false],
];

for (const [accept, expected] of CASES) {
  test(`Accept: ${accept} gets ${expected ? "Markdown" : "HTML"}`, () => {
    assert.equal(prefersMarkdown(accept), expected);
  });
}
