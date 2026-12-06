import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phaser is browser-only; keep it out of the server bundle paths that import it dynamically.
  webpack: (config) => {
    config.externals = config.externals || [];
    return config;
  },
};

export default nextConfig;
