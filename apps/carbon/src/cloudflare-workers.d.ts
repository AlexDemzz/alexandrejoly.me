declare module "cloudflare:workers" {
  /** Bindings declared in `wrangler.jsonc`. */
  export const env: {
    ASSETS: { fetch: (request: Request) => Promise<Response> };
  };
}
