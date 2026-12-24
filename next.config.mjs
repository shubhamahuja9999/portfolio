/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The plain résumé is a static file, so it loads without any JavaScript.
  async rewrites() {
    return [{ source: "/resume", destination: "/resume.html" }];
  },
};
export default nextConfig;
