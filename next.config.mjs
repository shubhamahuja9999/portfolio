/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack(config) {
    config.output.environment = { ...config.output.environment, asyncFunction: true }; // every browser that can run the race has async/await
    return config;
  },
  // Pictures and fonts rarely change, so browsers may keep them for a day.
  async headers() {
    return ["/projects/:file*", "/certificates/:file*", "/fonts/:file*", "/person.bin"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    }));
  },
  // The plain résumé is a static file, so it loads without any JavaScript.
  async rewrites() {
    return [{ source: "/resume", destination: "/resume.html" }];
  },
};
export default nextConfig;
