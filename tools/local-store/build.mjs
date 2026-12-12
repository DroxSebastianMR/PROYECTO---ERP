import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = require(createRequire(require.resolve("vite/package.json")).resolve("esbuild"));

await build({
  entryPoints: ["server/server.ts"],
  outfile: ".local/server.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  target: "node22",
});
