interface MediaRange {
  quality: number;
  subtype: string;
  type: string;
}

const QUALITY_PARAMETER = /^q=(?<quality>[\d.]+)$/iu;

const parseAccept = (accept: string): MediaRange[] =>
  accept.split(",").flatMap((entry) => {
    const [range = "", ...parameters] = entry
      .split(";")
      .map((part) => part.trim());
    const [type, subtype] = range.toLowerCase().split("/");
    if (!(type && subtype)) {
      return [];
    }
    const qualityMatch = parameters
      .map((parameter) => QUALITY_PARAMETER.exec(parameter))
      .find((match) => match !== null);
    const quality = qualityMatch ? Number(qualityMatch.groups?.quality) : 1;
    return Number.isNaN(quality) ? [] : [{ quality, subtype, type }];
  });

/** RFC 9110 §12.5.1: the most specific range that matches sets the quality. */
const preferenceFor = (ranges: MediaRange[], mediaType: string) => {
  const [type, subtype] = mediaType.split("/");
  const exact = ranges.find(
    (range) => range.type === type && range.subtype === subtype
  );
  const match =
    exact ??
    ranges.find((range) => range.type === type && range.subtype === "*") ??
    ranges.find((range) => range.type === "*" && range.subtype === "*");
  return { exact: exact !== undefined, quality: match?.quality ?? 0 };
};

/**
 * Whether a request asks for Markdown over HTML. A tie goes to Markdown only
 * when the client names `text/markdown` itself: wildcards keep serving HTML.
 */
export const prefersMarkdown = (accept: string | null): boolean => {
  if (accept === null) {
    return false;
  }
  const ranges = parseAccept(accept);
  const markdown = preferenceFor(ranges, "text/markdown");
  const html = preferenceFor(ranges, "text/html");
  return (
    markdown.quality > html.quality ||
    (markdown.exact &&
      markdown.quality > 0 &&
      markdown.quality === html.quality)
  );
};
