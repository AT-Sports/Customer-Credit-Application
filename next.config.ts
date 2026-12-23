import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Rendered in Node route handlers; keep it out of the server bundle.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Dev only: let phones/tablets on the same Wi-Fi load the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Only AT Sports pages may embed the form.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://atsports.com https://*.atsports.com" },
        ],
      },
    ];
  },
};

export default nextConfig;
