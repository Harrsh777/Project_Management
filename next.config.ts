import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
    // Revisiting a page within 30s is instant; any save/mutation still invalidates it.
    staleTimes: { dynamic: 30 },
  },
};

export default config;
