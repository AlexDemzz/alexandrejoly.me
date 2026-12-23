// Writes public/og/components/<name>.png for every registry item documented
// here (see documented-items.mjs) whose card changed: its title, description,
// row icon or the card itself, and public/og/components.png for the index,
// whose card shows every row icon. Each agent skill in skills.json gets
// public/og/skills/<name>.png the same way, and the skills index, the lab and
// its ascii, dither-wave, formula-2030, formula-1 and literal-ui pages one card
// each (PAGES). The writing index gets public/og/writing.png, and each article
// in writing.json public/og/writing/<slug>.png.
// Hashes of those inputs live in og-images.lock.json; a run with nothing stale
// starts nothing. `--force` redraws every card. Stale cards are screenshotted
// from a dev server's /og/<card> in a light colour scheme.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

import { documentedItems } from "./documented-items.mjs";

const PORT = 3099;
const ORIGIN = `http://localhost:${PORT}`;
const READY_TIMEOUT_MS = 60_000;
const OUT_DIR = new URL("../public/og/", import.meta.url);
const INDEX = "components";
const LOCK = new URL("og-images.lock.json", import.meta.url);
const CARD = new URL("../src/components/og-card.tsx", import.meta.url);
const SKILL_ICON = new URL("../src/components/skill-icon.tsx", import.meta.url);
const SKILL_PREFIX = "skills/";
const LAB_ICON = new URL("../src/components/lab-icon.tsx", import.meta.url);
const DITHER_ICON = new URL(
  "../src/components/dither-icon.tsx",
  import.meta.url
);
const FORMULA_ICON = new URL(
  "../src/components/formula-icon.tsx",
  import.meta.url
);
const FORMULA1_ICON = new URL(
  "../src/components/formula1-icon.tsx",
  import.meta.url
);
const LITERAL_ICON = new URL(
  "../src/components/literal-icon.tsx",
  import.meta.url
);
const TOAST_ICON = new URL("../src/components/toast-icon.tsx", import.meta.url);
const CAROUSEL_ICON = new URL(
  "../src/components/carousel-icon.tsx",
  import.meta.url
);
const RADIO_ICON = new URL("../src/components/radio-icon.tsx", import.meta.url);
const WRITING_ICON = new URL(
  "../src/components/writing-icon.tsx",
  import.meta.url
);
const ARTICLE_PREFIX = "writing/";
const TYPEWRITER_ICON = new URL(
  "../src/components/typewriter-icon.tsx",
  import.meta.url
);
const DRAWER_ICON = new URL(
  "../src/components/drawer-icon.tsx",
  import.meta.url
);
/** Cards whose copy lives in og-card.tsx, keyed by their path under /og/. */
const PAGES = {
  lab: LAB_ICON,
  "lab/ascii": LAB_ICON,
  "lab/dither-wave": DITHER_ICON,
  "lab/formula-1": FORMULA1_ICON,
  "lab/formula-2030": FORMULA_ICON,
  "lab/literal-ui": LITERAL_ICON,
  "lab/literal-ui/carousel": CAROUSEL_ICON,
  "lab/literal-ui/drawer": DRAWER_ICON,
  "lab/literal-ui/typewriter": TYPEWRITER_ICON,
  "lab/literal-ui/radio": RADIO_ICON,
  "lab/literal-ui/toast": TOAST_ICON,
  skills: SKILL_ICON,
  writing: WRITING_ICON,
};

const read = (url) => readFile(url, "utf-8");
const readJson = async (url) => JSON.parse(await read(url));

const registry = await readJson(new URL("../registry.json", import.meta.url));
const items = documentedItems(registry);
const skills = await readJson(new URL("../skills.json", import.meta.url));
const card = await read(CARD);
const skillIcon = await read(SKILL_ICON);
const articles = await readJson(new URL("../writing.json", import.meta.url));
const writingIcon = await read(WRITING_ICON);

// A card redraws only when an input hashed below changes, so an icon the card
// imports without being hashed would leave its card stale and reported fresh.
const CARD_ICON_IMPORT = /from "@\/components\/(?<name>[\w-]+-icon)"/gu;
const hashedIcons = new Set(
  [SKILL_ICON, ...Object.values(PAGES)].map((icon) => icon.pathname)
);
for (const { groups } of card.matchAll(CARD_ICON_IMPORT)) {
  const icon = new URL(`../src/components/${groups.name}.tsx`, import.meta.url);
  if (!hashedIcons.has(icon.pathname)) {
    throw new Error(
      `og-card.tsx draws ${groups.name}, which no card hashes: add it to PAGES`
    );
  }
}

const previous = existsSync(LOCK) ? await readJson(LOCK) : {};

const iconSource = async (name) => {
  const icon = new URL(`../src/components/${name}-icon.tsx`, import.meta.url);
  if (!existsSync(icon)) {
    throw new Error(`No row icon at src/components/${name}-icon.tsx`);
  }
  return await read(icon);
};

const hash = (inputs) =>
  createHash("sha256").update(JSON.stringify(inputs)).digest("hex");

const icons = Object.fromEntries(
  await Promise.all(
    items.map(async ({ name }) => [name, await iconSource(name)])
  )
);

const hashes = {
  ...Object.fromEntries(
    items.map(({ description, name, title }) => [
      name,
      hash([title, description, icons[name], card]),
    ])
  ),
  [INDEX]: hash([Object.entries(icons), card]),
  ...Object.fromEntries(
    skills.map(({ description, name }) => [
      `${SKILL_PREFIX}${name}`,
      hash([name, description, skillIcon, card]),
    ])
  ),
  ...Object.fromEntries(
    articles.map(({ rowDescription, slug, title }) => [
      `${ARTICLE_PREFIX}${slug}`,
      hash([title, rowDescription, writingIcon, card]),
    ])
  ),
  ...Object.fromEntries(
    await Promise.all(
      Object.entries(PAGES).map(async ([key, icon]) => [
        key,
        hash([await read(icon), card]),
      ])
    )
  ),
};

/** Where each card is served, and where its PNG goes under public/og/. */
const target = (key) => {
  if (key === INDEX) {
    return { file: `${INDEX}.png`, path: `/og/${INDEX}` };
  }
  if (
    key in PAGES ||
    key.startsWith(SKILL_PREFIX) ||
    key.startsWith(ARTICLE_PREFIX)
  ) {
    return { file: `${key}.png`, path: `/og/${key}` };
  }
  return { file: `components/${key}.png`, path: `/og/components/${key}` };
};

const force = process.argv.includes("--force");
const stale = Object.keys(hashes).filter(
  (key) =>
    force ||
    previous[key] !== hashes[key] ||
    !existsSync(new URL(target(key).file, OUT_DIR))
);

const waitForServer = async (deadline = Date.now() + READY_TIMEOUT_MS) => {
  try {
    await fetch(ORIGIN);
  } catch {
    if (Date.now() > deadline) {
      throw new Error(`Dev server did not answer on ${ORIGIN}`);
    }
    await delay(500);
    await waitForServer(deadline);
  }
};

const capture = async (keys) => {
  const { chromium } = await import("playwright");
  const server = spawn(
    "pnpm",
    ["exec", "vite", "dev", "--port", String(PORT), "--strictPort"],
    // Its own process group, so the kill below reaches vite and not only pnpm.
    // No card reads GitHub, so a checkout without the token still draws them.
    {
      cwd: new URL("..", import.meta.url),
      detached: true,
      env: { GITHUB_TOKEN: "local-dev-placeholder", ...process.env },
      stdio: "ignore",
    }
  );
  try {
    await waitForServer();
    await mkdir(new URL("components/", OUT_DIR), { recursive: true });
    await mkdir(new URL(SKILL_PREFIX, OUT_DIR), { recursive: true });
    await mkdir(new URL(ARTICLE_PREFIX, OUT_DIR), { recursive: true });
    await mkdir(new URL("lab/literal-ui/", OUT_DIR), { recursive: true });
    const browser = await chromium.launch();
    const context = await browser.newContext({
      colorScheme: "light",
      reducedMotion: "reduce",
      viewport: { height: 630, width: 1200 },
    });
    await Promise.all(
      keys.map(async (key) => {
        const { file, path } = target(key);
        const page = await context.newPage();
        await page.goto(`${ORIGIN}${path}`, { waitUntil: "networkidle" });
        await page.locator("[data-og-card]").screenshot({
          animations: "disabled",
          path: new URL(file, OUT_DIR).pathname,
        });
      })
    );
    await browser.close();
  } finally {
    process.kill(-server.pid);
  }
};

if (stale.length === 0) {
  console.log("OG images up to date");
} else {
  await capture(stale);
  await writeFile(LOCK, `${JSON.stringify(hashes, null, 2)}\n`);
  console.log(`OG images redrawn: ${stale.join(", ")}`);
}
