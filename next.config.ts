import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain files in out/, no server. Cloudflare serves them.
  output: "export",
};

export default nextConfig;
