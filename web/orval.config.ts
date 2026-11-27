import { defineConfig } from "orval";

export default defineConfig({
  mupol: {
    input: {
      target: "../api/openapi.json",
    },
    output: {
      target: "./src/lib/api/generated/client.ts",
      client: "fetch",
    },
  },
});
