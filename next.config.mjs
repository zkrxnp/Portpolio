/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // 글 목록은 /blog → /research로 옮겼습니다. 예전 주소로 들어와도 같은 글로 갑니다.
  async redirects() {
    return [
      { source: '/blog', destination: '/research', permanent: true },
      { source: '/blog/:slug', destination: '/research/:slug', permanent: true },
    ]
  },
}

export default nextConfig
