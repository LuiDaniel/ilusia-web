import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // El inicio se arma bajo demanda y queda en caché (ISR) como "/inicio/principal".
  // Ver app/(tienda)/inicio/[vista]/page.tsx y docs/arquitectura.md, decisión 21.
  async rewrites() {
    return [{ source: "/", destination: "/inicio/principal" }];
  },
};

export default nextConfig;

// Permite usar los bindings de Cloudflare (D1, R2…) también con `npm run dev`.
initOpenNextCloudflareForDev();
