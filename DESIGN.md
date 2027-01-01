---
colors: # role of each token; values (oklch, light and dark) live in packages/ui/src/styles/theme.css
  background: page
  foreground: row titles, links, headings, the name, the pull quote and its rule
  muted-foreground: prose, descriptions, section titles, counts, link underline on hover
  subtle-foreground: decorative marks (heading `#`, breadcrumb `/`)
  faint-foreground: footer
  border: hairline rules
  underline: resting link underline
  muted: code block and file tree fill, social icon hover
  accent: raised fills in stock components
  card: row logos, alerts, popovers and dialogs
  selection: text selection
  scrollbar: scroll thumb, 3:1 on the page and on `muted`
  destructive: errors
  warning: warning icons only
typography:
  body: { family: system-ui, size: 16px, weight: 400, line-height: 1.625 }
  statement: { family: system-ui, size: 20px, weight: 400, line-height: 1.625 }
  name: { family: system-ui, size: 20px, weight: 500, line-height: 1.625 }
  heading: { family: system-ui, size: 16px, weight: 500, line-height: 1.625 }
  docs-title: { family: system-ui, size: 20px, weight: 500, line-height: 1.375 }
  docs-section-title: { family: system-ui, size: 18px, weight: 500, line-height: 1.375 }
  row-title: { family: system-ui, size: 16px, weight: 500, line-height: 1.625 }
  link: { family: system-ui, size: 16px, weight: 500, line-height: 1.625 }
  control: { family: system-ui, size: 14px, weight: 500, line-height: 20px }
  dense: { family: system-ui, size: 14px, weight: 400, line-height: 20px }
rounded: { logo: 9999px, favicon: 5px, focus: 5px, card: 16px, outer-card: 24px }
spacing: { column: 624px, docs: 864px, lab: 1152px, sidebar: 192px, sidebar-gap: 48px, gutter: 24px, page-y: "48px, 128px from sm, 64px from md", section-y: 40px, page-break: 64px, section-gap: 48px, row-y: 14px }
components:
  row: { text: "{colors.foreground}", padding-y: 14px, hover: title underline }
  row-description: { text: "{colors.muted-foreground}" }
  row-logo: { size: 36px, radius: "{rounded.logo}", fill: "{colors.card}", shadow: hairline }
  section-title: { text: "{colors.muted-foreground}", position: above, count: tabular }
  link: { text: "{colors.foreground}", underline: "{colors.underline}", underline-hover: "{colors.muted-foreground}", offset: 3px }
  link-favicon: { size: 16px, radius: "{rounded.favicon}" }
---

# DESIGN — alexandrejoly.me

The one design system of the monorepo (`@portfolio/ui`), for the site and the docs sites. **Site** holds the rules for every page; articles add **Writing**, docs pages add **Docs pages**, Lab pages add **Lab**, and the docs sites' home pages add **Library landings**.

## Site

### Overview

The mark over a one-sentence 20px statement, then sections whose titles sit above open rows. A neutral palette warmed to hue 70 in light and cooled to slate (hue 255) in dark, the system font at a 16px reading size, one column. Spacing separates sections and rows; the header is the identity alone.

### Colour

- Neutrals carry hue 70 in light and hue 255 in dark, at chroma ≤ 0.008, too low to read as a colour. Dark is cool because a warm near-black reads as yellow. `destructive` and `warning` are the only saturated tokens, kept for errors and warning icons.
- In light mode the page is a light grey, and `muted`, `accent` and `card` sit lighter than it, close to white, so a fill reads as raised. Dark keeps its near-black page.
- Prose is `muted-foreground` by default; row titles and links stand out by switching to `foreground`.
- `border` draws the hairline: tables, the docs cards and FAQ rows.
- `underline` is the resting link underline, `muted-foreground` its hover colour.
- Dark mode follows `prefers-color-scheme`, with no toggle.

### Typography

- Geist Variable on every platform, then the system UI stack. Geist is the only webfont. Text from 16px up is tracked -1%; 14px and smaller stays at 0. `font-variant-ligatures: none`, antialiased, `text-wrap: pretty` on prose and rows.
- 16px is the reading size: prose, rows, links and the `heading` level. Display text steps up: 20px for the statement and page titles, 18px for docs section titles. Controls and dense content step down: 14px for buttons, tabs, toggles, tables, panels, code blocks and the footer; compact sizes go smaller, 12.8px for `sm` buttons and toggles, 12px for `xs` buttons and `sm` code blocks.
- Line-height 1.625 for reading text and the statement, 1.375 for docs titles.
- Weight carries the hierarchy within a size, on two weights only: 500 for headings, the name, row titles, links and controls; 400 for body, the rest of the statement, descriptions and section titles. Build hierarchy with weight and colour first, and step the size only along this scale.
- Counts use `tabular-nums`.

### Shape

- Surfaces sit flat on the page. Cards appear only where content needs a container: code blocks, the docs cards (see Docs pages), an article's figures and file trees (see Writing) and a library landing's hero card (see Library landings).
- Row logos are 36px `card` circles on the hairline shadow. Their icon sits at `muted-foreground` 80% and lights to `foreground` while the row is hovered or focused. Favicons inside links are 16px with a 5px radius.
- Glyphs are line icons on a 24px grid at 16px, with a 2px stroke and round caps and joins, the weight of the mark. Only small marks are filled.

### Layout

- **Column** `max-w-column` (624px, a 576px measure inside the `px-6` gutters), `py-12 sm:py-32 md:py-16`: every page without navigation. Everything in a section stays within the column, hover states included.
- **Index page** (`IndexPage`): a crumb to the root, the `h1` with its intro flush under it, then one titled list of rows to its pages. Each page under an index carries a crumb back to it.
- Sections: the title above its rows with a 16px gap, at every width. On a page of sections, they sit 48px apart and 64px from the header and the footer, in a `SectionStack` of `Section spacing="none"`, so the breaks around them read larger than the gaps between them.
- The first row of a section has no top padding, so its title lines up with the section title, and the last row has no bottom padding, so the gap after it is the visible one.

### Components

- **Section** (`Section`, `SectionTitle`, `SectionContent`): the title always sits above the content, a 16px title in `muted-foreground`; `variant="stacked"` makes it the 18px docs section heading in `foreground`. It carries the 40px above and below; `spacing="none"` drops it for a column that spaces its sections with a gap (see Library landings › Rhythm).
- **Row list** (`Rows`): rows run newest first, everywhere. On the home page, each section shows its newest rows and puts its total count inline in the section title (`Projects (7)`), with `tabular-nums`. When the section has an index page, the whole title and count form one link with a single underline, muted until hover or focus; the footer does not repeat those links. An index page lists every row.
- **Row** (`ItemLight`): optional round logo (`ItemLightMedia`), title over description, no rule, no right-hand aside, no fill. Titles wrap to as many lines as they need; recognition rows keep their year in parentheses at the end of the title.
- **Item** (`Item`, `variant="underline"`): the compact row of link lists, at the 16px reading size, the title in medium weight (500) on one line, flush on its description, both at 1.625 line height, and the description on up to two: no horizontal padding, no fill; the title underlines and the media lights to `foreground` while the row is hovered or focused.
- **Text link** (`TextLink`, `link-text`): `foreground`, weight 500, underline in `underline` at 3px; may lead with a favicon.
- **Heading** (`Heading`): 16px at 500 in `foreground`, any level through `render`; `variant="title"` is the 20px page title.
- **Button** (`Button`): shadcn's Button, rounded-full at every size; inside a button group the compact sizes (`xs`, `sm`, `icon-xs`, `icon-sm`) turn `rounded-lg`.
- **Tabs and toggles** (`Tabs`, `ToggleGroup`, `Toggle`): rounded-full like the button, list and items alike. A tab list wider than its column scrolls sideways, its edges faded with `scroll-fade-x`.
- **Code** (`Code`, `CodeBlock`): system mono. Inline code is `foreground` at the surrounding size (`muted-foreground` for secondary code such as types). Blocks are a `muted` card at 16px radius with no border, Shiki's vitesse colours highlighted at build time, and a ghost copy button at the top end, or in the header next to a file title, shown on hover or focus and always on touch devices. Capped blocks fade top and bottom with `scroll-fade-y`.
- **Breadcrumb** (`Breadcrumb`): the way up on every page but the root, above the title, never including the page itself, mirroring the page's `BreadcrumbList` JSON-LD up to the parent. Text links at body size, separated by a `/` in `subtle-foreground`.
- **Meter** (`Meter`, Base UI's meter): a measured reading, never progress. The label in `foreground` at 500, the value at the end in `muted-foreground` with `tabular-nums`, then a 12px track of 2px ticks on a 5px pitch: lit ticks in `foreground`, the rest in `border`. The fill keeps its first tick lit, so a near-zero reading still reads as running.
- **Identity** (`Identity`, `IdentityMark`, `IdentityStatement`, `IdentityName`): a 40px mark over one balanced 20px sentence in `muted-foreground`, 24px below it, the name a run-in `h1` in `foreground` at 500. Anything under the statement sits 20px below it. The mark is a single 2px round-capped line on a 24px grid, the same weight in the header and the favicon.

### States

- Hover, only on `(hover: hover)` devices, 200ms ease-out: a row underlines its title, a link darkens its underline, an icon button takes a `muted` fill. Rows respond with the title underline and the media alone.
- Focus: 2px `ring` outline, 2px offset; a focused row also underlines its title.
- Row media acts out its row on hover or focus, with `ease-settle`, and eases back to rest on leave: a short move (200–600ms) or a loop. Rows with a photo backdrop fade it in from 115% scale and turn the icon white. Each icon file owns its timings.
- Selection: `selection` fill.
- Load: the mark draws itself once (`animate-mark-draw`, `animate-mark-draw-late`).
- `prefers-reduced-motion`: transitions, the draw-on and the media motion off; the mark and logos show at rest.

## Writing

- **Layout:** the column. The header is the crumb, then the page title (`Heading variant="title"`) with its date under it in `muted-foreground`, then the lede as plain prose.
- **Sections:** the docs section (`Section variant="stacked"`), its title linked by its heading anchor.
- **Figures** (`Figure`): an animation. It sits in the Preview's hairline card at 16px radius with no fill, so it keeps the page background in both colour schemes, starts only once it is in view, and its caption sits centred below it in `muted-foreground` at 14px. As on the Hero card's film, the whole card is its play/pause button, with a `secondary` `sm` Pause/Play pill at its bottom-start corner that hides while it plays until the card is hovered or focused; a pause holds the scene where it stands. Scenes are built with the `stageshow` kit vendored in `apps/web/src/stageshow/kit` and follow its rules.
- **Figure style:** every figure in a piece reads as one set, drawn from the theme in both colour schemes.
  - Subject: one, centred, at least 48px from the card's edges (24px on a phone), and no wider than the story needs. Only a phone or an app screen may run off the bottom edge.
  - Alignment: inside a surface, every line starts on its content edge or on a real column (a dot, icon or avatar plus its gap), never a few pixels off; a list shares its columns across its rows, and its trailing items share one right edge.
  - Colour: the page as ground, one raised surface (`card`, `secondary` in dark), a well for a surface nested in it or made active, hairlines in `border`, ink in `foreground`, `muted-foreground` and `faint-foreground`. Blue is the one accent, for selection, focus and the primary action. Red, orange and green appear only when the story is about a status; text on them is ink on a tint, or white on red. Depth comes from surfaces and hairlines; only a floating layer takes a soft shadow.
  - Text: only where the story needs it, such as a prompt or an annotation's words. Screens show bars, not labels, statuses or counts. Names and body are 12px sans; code and annotations are 10px mono. An annotation's leader meets its note at the note's centre and touches the exact element it marks. A tag on a phone screen stands outside the phone, level with what it marks: text drawn on the scaled screen falls below 10px.
  - Forms: a diagram, a figure that shows a path rather than a screen, draws its steps as the same raised surfaces and hairlines as a screen, one size and one gap, joined by dashed arrows in `muted-foreground` that land on the centres of their edges, with no colour; what travels between steps is centred on them. A phone is a black iPhone: the kit's `pro` frame in its black titanium band. A before and after is two subjects side by side, each under a `Before` or `After` pill. Code is mono lines on the raised surface, on its label's left edge, with no inner well; a diff prefixes them `-` and `+`.
  - Motion: one thing moves at a time, then holds. Interface transitions take 200–300ms, ease-out. Every figure loops: it goes back to its first frame in one quick motion in place, or out of sight, never by a cut, and it never rests on an empty card; a loop may start on its finished frame and rebuild in place. A scrolling log moves one track by a transform; its lines leave under the crop or a fade.
- **Tables** (`Table`): a list of names and what each one is or does. The first column names the row, a third of the width, and its code tokens never break.
- **File tree** (`FileTree`): a folder drawn on the code block's `muted` ground, a Phosphor folder or file icon before each name in mono, its note in `muted-foreground` beside it from `sm` and under it below. A folder's entries hang off a 1px `border` guide under its icon. A long tree collapses like a full source in a code block: its first rows behind a ghost `xs` Show more, then capped and scrolling once expanded.
- **Pull quotes** (`PullQuote`, a Markdown `>`): a line lifted out of the prose to pop, set as the statement (20px, 400) behind a 2px `foreground` rule, its first paragraph in `foreground` and the rest in `muted-foreground`.
- `prefers-reduced-motion`: a figure shows its last frame, without its pill.

## Lab

- **Layout:** the Docs layout (Docs pages › Layout), with the Lab sidebar in place of the components one. A page's header is its crumb, its name, and a credit flush under it.
- **Slot grid:** a list drawn as squares instead of rows, two columns below `sm` and three from `sm`, 12px apart, each a hairline at 16px radius with no fill. Filled slots come first, then empty ones until the last row is full.
  - A filled slot is a link: its item's poster at rest, every item at one shared scale, over the item's name in `foreground` at 500 and 14px, which underlines on hover or focus. Hovering or focusing it plays the item's signature motion on the live item, through the item's own API, never on an image; leaving puts it back, unless the motion is a step. The live item is inert and hidden from screen readers. With `prefers-reduced-motion` it settles on the motion's final frame.
  - An empty slot is a dashed hairline around nothing: no name, no hint of what is to come, hidden from screen readers, and not a link.

### Interactive canvases

- **Accent:** `--lab-hot`, with `--lab-hot-ink` on it, scoped by `data-lab`: the one accent the Lab allows, for what sits under the hand. No other page uses it.
- **Gestures**, by the `gestures` rules: the track phase follows the pointer 1:1, the release hands its velocity on to a spring or a momentum decay, and a hold charges linearly and cancels in 200ms ease-out. A canvas is `touch-pan-y`: a touch that starts up or down scrolls the page, any other plays the scene.
- **Loop:** a canvas draws only while it is on screen and its scene still moves, never below 60 frames a second. Readouts update at most every 90ms.
- `prefers-reduced-motion`: idle drifts, momentum, bounces and bursts are off; what the pointer moves directly still follows it, and every scene settles on its final frame.

### Borrowed looks

An experiment rebuilt after another product, or an item shown in a scene, keeps that look instead of the site's: its own tokens, scoped to the page, never `theme.css` or `@portfolio/ui`. It keeps the same tones in both colour schemes, on a stage with 16px corners that reads on either page.

### Registry items in the Lab

- A registry item documented in the Lab follows the docs page sequence (Docs pages › Components), at the docs measure, every block included. No intro or prose between the sections.
- **Main demo:** the item at full size, and the one live instance at the top of the page. It may stand in a scene the page draws around it (Lab › Borrowed looks); the examples keep the plain Preview, and the item paints nothing behind itself.

## Docs pages

Two engines, one look: the site draws its docs pages with its own layout (Layout, Components below); the docs sites render their MDX with Fumadocs (Fumadocs below).

### Layout

- **Docs** `max-w-docs` (864px, the column plus the sidebar and its gap), same padding as the column. From `md`, a 192px sticky sidebar and a 48px gap, then the content at the column's 576px measure. Below `md`, the content alone in the column.
- Three heading levels: the page title (`Heading variant="title"`), section titles (`Section variant="stacked"`), and example and API part titles at the 16px `heading`.
- **Sequence:** the crumb, the 20px title and a one-sentence description, the main demo behind Preview and Code tabs, Installation, Usage as an imports card and a markup card, Examples past the main demo, then the API reference. Installation shows the command alone when the item spans several files.

### Components

- **Docs sidebar** (`DocsSidebar`, on `Sidebar` with `collapsible="none"`): desktop shows the breadcrumb on top, then one `muted-foreground` link per page; the current one is `foreground`, hover underlines. On desktop, Mod+B hides or shows the sidebar; no button does. While it is hidden the container keeps its width, the page takes all of it, and the page header shows its crumb. No border, no fill. On mobile the page header keeps the breadcrumb with a menu icon button at the end, which opens the same list, labelled with the section's name, in a sheet closed by a "Close" text link.
- **Heading anchor** (`HeadingAnchor`): each section, example and API part title links to its own `#id`, keeping its colour, and underlines on hover or focus like a sidebar link. A decorative `#` in `subtle-foreground` sits in the 24px margin before it (in a 24px box after it below `sm`), shown while the title is hovered or focused and always on touch devices. Headings keep 24px of scroll margin.
- **Preview** (`Preview`): a live demo in a card drawn by a single hairline at 16px radius, no fill, so demos keep the page background. A control that only serves the docs is drawn by the Preview, never by the demo, so no Code tab shows it: a ghost icon button in its top end with a tooltip, secondary while pressed, over a backdrop blur so it reads on the scene under it.
- **Code heights:** install commands and Usage show in full, Usage split into an imports card and a markup card; an example's code scrolls within 288px; the full source collapses to 256px behind a centred ghost "Show more" in the footer, then scrolls within 384px.
- **Panel** (`Panel`): the Preview's hairline card around one component part's API (name, description, table), 24px between panels, content at 14px. The table runs edge to edge; its outer cells and the header take the 20px inset (24px from `sm`).
- **API reference** (`Table`): one table per part, labelled by its heading. Prop (row header, description under it in `muted-foreground`) | Type (`muted-foreground` code) | Default (`foreground` code, an em dash when none); the Default column is dropped when no prop has one, and below `sm` the default moves under the description. Type and Default columns share fixed widths so stacked tables line up; their tokens never break mid-word. Hairline rules, 14px row padding, no hover fill.

### Fumadocs

- Stock Fumadocs, restyled into the site's docs pages. No rules and no fills, except the TOC track and the cards Docs pages › Components keeps.
- Shiki's dark colours follow the system like the rest, so the theme switch is off.
- Layout: the sidebar and the content share one centred block like `max-w-docs` (192px sidebar, 48px gap, the 576px measure), and the TOC sits beside them in a 240px column from `xl`. Sidebar, page and TOC start 64px from the top, the first TOC item level with the page title.
- Sidebar: the site name as a text link on top, group labels at the 16px `heading`, then text links like the docs sidebar. It has no footer and does not collapse.
- TOC: titles in `muted-foreground`, the visible ones in `foreground`, beside a 1px `border` track. One 1px `foreground` bar spans the visible titles and glides between them, anchored to the first and last; without anchor positioning the bar drops and the titles keep the state.
- Mobile: the docs page header, the crumb with a menu icon button at the end, which opens Fumadocs' drawer with a "Close" text link in place of its close icon.
- A page: the 20px title, a 16px description, an optional row of page actions, then the body 40px below. Section titles are `HeadingAnchor` headings in the docs section rhythm: 16px to their content, 80px between sections, 48px above a 16px subheading that sits flush on its text, 12px between paragraphs and 24px around blocks. Prose is `muted-foreground`, links, bold and code `foreground`. 48px under the page, only the way forward: an `underline` Item titled "Next: " and the next page's name, its description under it; the sidebar holds the way back. Then the footer 64px lower.
- Demos sit behind Preview and Code tabs: the demo in a `Preview`, the code capped at 288px with `scroll-fade-y`. A headless library's demos draw their own backdrop and panel, to show that the library ships no look of its own.

## Library landings

The home pages of the docs sites, built from `@portfolio/ui`.

- Header in the column: the 40px mark with an outline repository button at the end, a 20px statement that opens with the `h1` name, then one large button.
- **Hero card:** the one card a landing allows, wider than the column (`max-w-breakout`, 816px), showing the product live. A card that nests others keeps its radii concentric (outer radius minus the inset). A film in it plays only when clicked, muted and once, with a Play/Pause/Replay pill at its bottom-start corner, in the appearance that matches the page.
- Then the sections, in the column.
- **Rhythm**, as on the Site: 64px at each break of the page (header to hero card, hero card to the first section, the last section to the closing call, the closing call to the footer), 48px between two sections, 16px between a section's title and its content. A section is a sibling in a `gap-12` column with no padding of its own (`Section spacing="none"`), so two sections never stack their 40px into 80px and read further apart than the hero.
- **FAQ:** disclosure rows (`details`), the question in `foreground` at 500 with a `+` at the end that turns into `×` when open, the answer in body prose under it, a hairline between rows and none after the last.
- **Closing call**, aligned to the start: a 20px line in `foreground`, a sentence in `muted-foreground` 8px under it, the large button 24px lower, then any notes at body size, 24px under the button and 20px apart.
