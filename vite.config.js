import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nm = (pkg) => path.resolve(__dirname, "node_modules", pkg);

export default {
  envDir: "./examples",
  resolve: {
    dedupe: [
      "@luma.gl/core",
      "@luma.gl/engine",
      "@luma.gl/shadertools",
      "@luma.gl/webgl",
      "@luma.gl/constants",
      "@deck.gl/core",
      "@deck.gl/layers",
      "@deck.gl/react",
      "@deck.gl/widgets",
    ],
  },
  optimizeDeps: {
    exclude: ["@oceanum/deck-gl-grid"],
  },
  build: {
    target: "esnext",
    lib: {
      entry: "./src/index.js",
      formats: ["es"],
      fileName: "bundle",
    },
    rollupOptions: {
      external: [
        "@deck.gl/core",
        "@deck.gl/layers",
        "@luma.gl/core",
        "@oceanum/deck-gl-grid",
        "@oceanum/datamesh",
        /^@zarrita\//,
      ],
    },
  },
};
