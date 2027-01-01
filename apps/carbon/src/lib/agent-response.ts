import { prefersMarkdown } from "./accept.ts";
import { homeMarkdown, notFoundMarkdown } from "./markdown.ts";

type Fetch = (request: Request) => Promise<Response> | Response;

const READ_METHODS = new Set(["GET", "HEAD"]);

const markdownResponse = (request: Request, body: string, status: number) =>
  new Response(request.method === "HEAD" ? null : body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      vary: "Accept",
    },
    status,
  });

const withVaryAccept = (response: Response) => {
  const varied = new Response(response.body, response);
  varied.headers.append("vary", "Accept");
  return varied;
};

/** The router answers 406 to a request that doesn't accept HTML. */
const asHtmlRequest = (request: Request) => {
  const headers = new Headers(request.headers);
  headers.set("accept", "text/html");
  return new Request(request, { headers });
};

/**
 * Answers what reaches the Worker: `/` (see `run_worker_first` in
 * `wrangler.jsonc`) and every path without a static asset.
 */
export const respond = async (
  request: Request,
  { assets, render }: { assets: Fetch; render: Fetch }
): Promise<Response> => {
  const isHome = new URL(request.url).pathname === "/";
  const wantsMarkdown =
    READ_METHODS.has(request.method) &&
    prefersMarkdown(request.headers.get("accept"));

  if (isHome && wantsMarkdown) {
    return markdownResponse(request, homeMarkdown(), 200);
  }
  if (isHome) {
    const page = await assets(request);
    // No prerendered page yet in dev and while the build prerenders it.
    return withVaryAccept(page.status === 404 ? await render(request) : page);
  }
  if (wantsMarkdown) {
    const page = await render(asHtmlRequest(request));
    return page.status === 404
      ? markdownResponse(request, notFoundMarkdown(), 404)
      : withVaryAccept(page);
  }
  return withVaryAccept(await render(request));
};
