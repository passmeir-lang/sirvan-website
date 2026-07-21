/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pure static export → deployable on Cloudflare Pages FREE plan (no Node runtime).
  output: "export",
  // Folder-style URLs (/services/khodrobar/) → stable canonicals on static hosting.
  trailingSlash: true,
  reactStrictMode: true,
  // next/image server optimizer is unavailable in static export;
  // images are pre-optimized at build time by scripts/optimize-images.mjs (sharp → AVIF/WebP).
  images: { unoptimized: true },
}

export default nextConfig
