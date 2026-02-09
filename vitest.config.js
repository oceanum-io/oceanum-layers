import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.js"],
  },
  resolve: {
    alias: {
      "@oceanum/deck-gl-grid": path.resolve(
        __dirname,
        "test/__mocks__/deck-gl-grid.js",
      ),
      "@deck.gl/core": path.resolve(
        __dirname,
        "test/__mocks__/deck-gl-core.js",
      ),
      "@oceanum/datamesh": path.resolve(
        __dirname,
        "test/__mocks__/oceanum-datamesh.js",
      ),
    },
  },
});
