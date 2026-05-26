/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: '/Resume.pdf',
        destination: '/resume.pdf',
        permanent: true
      }
    ];
  }
};

export default nextConfig;
