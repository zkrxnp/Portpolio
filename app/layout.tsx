import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import Shell from '@/components/site/Shell'
import Footer from '@/components/site/Footer'
import { getContent } from '@/lib/models/SiteContent'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: '정현진 — 보안 포트폴리오',
    template: '%s — 정현진',
  },
  description: '리버싱과 시스템 해킹을 공부하는 정현진의 포트폴리오',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '정현진 — 보안 포트폴리오',
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#111c27',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 사이드바의 관심 분야는 관리자 > 소개에서 고칩니다(DB에 닿지 못하면 기본값).
  const { interests } = await getContent('about')
  return (
    // 색은 한 가지(밝은 본문 + 어두운 사이드바)만 씁니다. 토큰은 globals.css의 html[data-theme='light']에 있습니다.
    // data-scroll-behavior: 페이지를 옮길 때는 즉시 이동하고, 같은 페이지 안의 이동만 부드럽게 합니다(Next 16).
    <html lang="ko" data-theme="light" data-scroll-behavior="smooth">
      <body className="antialiased">
        <a href="#main" className="skip">본문으로 건너뛰기</a>
        <Shell footer={<Footer />} interests={interests}>{children}</Shell>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
