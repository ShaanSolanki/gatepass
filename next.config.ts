import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server actions carry image uploads (banner, logo, gallery), so allow more than the 1 MB default.
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
};

export default nextConfig;
