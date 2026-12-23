import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Komponentləri avtomatik yadda saxlayan React Compiler (Rust versiyası).
  reactCompiler: true,
  agentRules: false,
  serverExternalPackages: ["@libsql/client", "libsql"],
  experimental: {
    turbopackRustReactCompiler: true,
    agentUpgrade: false,
    // Şikayətə əlavə olunan şəkillər üçün (brauzer onları göndərməzdən əvvəl kiçildir).
    serverActions: { bodySizeLimit: "9mb" },
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
