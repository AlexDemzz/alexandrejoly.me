import type { Plugin } from "vite";

// The carousel's CarouselImage draws depth of field with img-auto-parallax,
// which can estimate a photo's depth in the browser: a 19 MB model run by ONNX
// Runtime, whose WebGPU wasm weighs 29 MB, past the 25 MiB a Cloudflare asset
// may weigh. Every photo here ships its depth map (`srcDepth`), so the page
// never estimates one: the runtime resolves to an empty module and the models
// to no URL, and neither is built or deployed. The package itself runs in the
// browser alone, so the Worker gets an empty module for it too.
const RUNTIME = /^onnxruntime-web(?:\/|$)/u;
const PACKAGE = /\/node_modules\/img-auto-parallax\//u;
const MODEL_URL = /new URL\("\.\.\/models\/[^"]+\.onnx", import\.meta\.url\)/gu;
const EMPTY = "\0no-depth-model";

export const noDepthModel = (): Plugin => ({
  enforce: "pre",
  load(id) {
    if (id === EMPTY) {
      return "export {};";
    }
    if (this.environment.config.consumer !== "client" && PACKAGE.test(id)) {
      return "export {};";
    }
    return null;
  },
  name: "no-depth-model",
  resolveId(source) {
    return RUNTIME.test(source) ? EMPTY : null;
  },
  transform(code, id) {
    if (!(PACKAGE.test(id) && MODEL_URL.test(code))) {
      return null;
    }
    return {
      code: code.replace(MODEL_URL, 'new URL("about:blank")'),
      map: null,
    };
  },
});
