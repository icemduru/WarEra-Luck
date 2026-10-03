import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.warera.io",
      },
      {
        protocol: "https",
        hostname: "app.warera.io",
      },
    ],
  },
};

export default nextConfig;
