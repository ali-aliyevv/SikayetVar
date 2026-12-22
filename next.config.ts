import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Komponentləri avtomatik yadda saxlayan React Compiler (Rust versiyası).
  reactCompiler: true,
  agentRules: false,
  experimental: {
    turbopackRustReactCompiler: true,
    agentUpgrade: false,
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
