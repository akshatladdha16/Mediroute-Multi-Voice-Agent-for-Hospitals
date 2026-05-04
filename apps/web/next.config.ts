import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Enable if needed for Prisma in edge
  },
  // Allow SSE connections to stay open
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
