import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;

// Permite usar los bindings de Cloudflare (D1, R2…) también con `npm run dev`.
initOpenNextCloudflareForDev();
