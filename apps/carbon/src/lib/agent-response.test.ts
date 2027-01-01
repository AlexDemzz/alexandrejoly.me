import assert from "node:assert/strict";
import { test } from "node:test";

import { respond } from "./agent-response.ts";

const PAGES: Record<string, string> = { "/": "<h1>Carbon</h1>" };
const HTML = { "content-type": "text/html; charset=utf-8" };

/** Like the asset layer: the prerendered home page, with its caching headers. */
const assets = (request: Request) => {
  if (request.headers.get("if-none-match") === '"home"') {
    return new Response(null, { headers: { etag: '"home"' }, status: 304 });
  }
  return new Response(request.method === "HEAD" ? null : PAGES["/"], {
    headers: { ...HTML, etag: '"home"' },
  });
};

/** Like the router: 406 without HTML in Accept, else the page or the 404 page. */
const render = (request: Request) => {
  const accept = request.headers.get("accept") ?? "*/*";
  if (!/text\/html|\*\/\*/u.test(accept)) {
    return Response.json({}, { status: 406 });
  }
  const page = PAGES[new URL(request.url).pathname];
  const body = page ?? "<h1>Page not found.</h1>";
  return new Response(request.method === "HEAD" ? null : body, {
    headers: HTML,
    status: page ? 200 : 404,
  });
};

const send = (path: string, accept: string, init: RequestInit = {}) =>
  respond(
    new Request(new URL(path, "https://carbon.alexandrejoly.me"), {
      ...init,
      headers: { accept, ...init.headers },
    }),
    { assets, render }
  );

test("the home page answers Markdown to a client that prefers it", async () => {
  const response = await send("/", "text/markdown");
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get("content-type"),
    "text/markdown; charset=utf-8"
  );
  assert.equal(response.headers.get("vary"), "Accept");
  assert.match(body, /^# Carbon\n/u);
  assert.match(body, /\(https:\/\/carbon\.alexandrejoly\.me\/download\)/u);
  assert.match(body, /\(https:\/\/carbon\.alexandrejoly\.me\/privacy\)/u);
});

for (const accept of ["text/html", "*/*", "text/markdown;q=0.5, text/html"]) {
  test(`the home page stays the prerendered HTML for ${accept}`, async () => {
    const response = await send("/", accept);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), HTML["content-type"]);
    assert.equal(response.headers.get("vary"), "Accept");
    assert.equal(response.headers.get("etag"), '"home"');
    assert.equal(await response.text(), PAGES["/"]);
  });
}

test("a revalidated home page stays a 304", async () => {
  const response = await send("/", "text/html", {
    headers: { "if-none-match": '"home"' },
  });

  assert.equal(response.status, 304);
  assert.equal(response.headers.get("vary"), "Accept");
});

test("the home page is rendered while it has no prerendered file", async () => {
  const response = await respond(
    new Request("https://carbon.alexandrejoly.me/"),
    { assets: () => new Response(null, { status: 404 }), render }
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), PAGES["/"]);
});

test("an unknown path answers a Markdown 404 with ways out", async () => {
  const response = await send("/nope", "text/markdown");
  const body = await response.text();

  assert.equal(response.status, 404);
  assert.equal(
    response.headers.get("content-type"),
    "text/markdown; charset=utf-8"
  );
  assert.equal(response.headers.get("vary"), "Accept");
  for (const path of ["/", "/llms.txt", "/sitemap.xml"]) {
    assert.ok(body.includes(`(https://carbon.alexandrejoly.me${path})`));
  }
});

test("an unknown path keeps the HTML 404 for browsers", async () => {
  const response = await send("/nope", "text/html");

  assert.equal(response.status, 404);
  assert.equal(response.headers.get("content-type"), HTML["content-type"]);
  assert.equal(response.headers.get("vary"), "Accept");
  assert.match(await response.text(), /Page not found/u);
});

for (const [path, accept] of [
  ["/", "text/markdown"],
  ["/", "text/html"],
  ["/nope", "text/markdown"],
  ["/nope", "text/html"],
] as const) {
  test(`HEAD ${path} for ${accept} is its GET without a body`, async () => {
    const head = await send(path, accept, { method: "HEAD" });
    const get = await send(path, accept);

    assert.equal(head.status, get.status);
    assert.deepEqual([...head.headers], [...get.headers]);
    assert.equal(await head.text(), "");
  });
}
