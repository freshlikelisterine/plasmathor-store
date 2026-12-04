import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Temporary: which language sits at the root (RO or a picker) is still open.
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
};

export default config;
