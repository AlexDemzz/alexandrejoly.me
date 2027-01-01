import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { env } from "cloudflare:workers";

import { respond } from "./lib/agent-response.ts";

export default createServerEntry({
  fetch: (request, opts) =>
    respond(request, {
      assets: (assetRequest) => env.ASSETS.fetch(assetRequest),
      render: (pageRequest) => handler.fetch(pageRequest, opts),
    }),
});
