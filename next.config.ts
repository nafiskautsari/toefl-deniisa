import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads the local SQLite DB at request time, so we use the
  // classic dynamic rendering model instead of Cache Components.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
