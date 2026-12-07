import { NextResponse, type NextRequest } from 'next/server'

/**
 * 관리 화면(/admin)은 로그인 없이 열립니다.
 * 다만 관리자 API의 쓰기 요청은 같은 출처(Origin)에서 온 것만 받아, 다른 사이트가
 * 방문자 브라우저를 시켜 몰래 글을 바꾸는 요청(CSRF)과 브라우저 밖 요청(curl 등)은 막습니다.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (pathname.startsWith('/api/admin/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.get('origin')
    if (!origin || origin !== req.nextUrl.origin) {
      return NextResponse.json({ error: '허용되지 않은 요청 출처입니다.' }, { status: 403 })
    }
  }

  // 로그인 화면은 더 쓰지 않으므로 관리 첫 화면으로 보냅니다.
  if (pathname === '/admin/login') return NextResponse.redirect(new URL('/admin', req.url))

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
