/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack(config) {
    config.output.environment = { ...config.output.environment, asyncFunction: true }; // every browser that can run the race has async/await
    return config;
  },
  // The plain résumé is a static file, so it loads without any JavaScript.
  async rewrites() {
    return [{ source: "/resume", destination: "/resume.html" }];
  },
};
export default nextConfig;
