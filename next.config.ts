import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Admin routes read posts from disk at request time.
  outputFileTracingIncludes: {
    "/admin/**": ["./content/blog/**"],
    "/api/admin/**": ["./content/blog/**"],
  },
};

export default nextConfig;
