import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La app es dinámica por naturaleza (branding, agenda y POS en tiempo real).
  // Desactivamos Cache Components para usar `force-dynamic` y evitar que el
  // build dependa de una conexión a PostgreSQL.
  cacheComponents: false,
  experimental: {
    // Fotos de check-in/check-out con cámara del celular.
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
  serverExternalPackages: ["firebase-admin", "@aws-sdk/client-s3"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
