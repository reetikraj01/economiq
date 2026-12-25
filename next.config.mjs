/** @type {import('next').NextConfig} */
// Static export: the whole site is pre-built from the JSON files in /data.
// NEXT_PUBLIC_BASE_PATH is only needed for GitHub Pages project sites (e.g. "/economiq").
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
