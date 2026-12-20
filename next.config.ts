import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./app/_lib/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ hostname: "utfs.io" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: [...STATIC_SECURITY_HEADERS] }];
  },
};

export default nextConfig;
