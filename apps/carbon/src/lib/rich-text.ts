/** Prose the React page and its Markdown version both render. */
export type Inline =
  | string
  | { emphasis: string }
  | { keys: string[] }
  | { href: string; text: string };

export type RichText = Inline[];
