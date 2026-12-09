import { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import createBundleAnalyzer from "@next/bundle-analyzer";

const nextConfig: NextConfig = {};

const withNextIntl = createNextIntlPlugin();
// Розділ 4.2.3/2.3 КРМ: аналіз реального розміру JS-бандла. Активується лише
// через ANALYZE=true (one-off прогін `next build`, навмисно БЕЗ --turbopack -
// @next/bundle-analyzer читає webpack-статистику, якої Turbopack не формує),
// не впливає на звичайні dev/build-скрипти.
const withBundleAnalyzer = createBundleAnalyzer({ enabled: process.env.ANALYZE === "true" });

export default withBundleAnalyzer(withNextIntl(nextConfig));
