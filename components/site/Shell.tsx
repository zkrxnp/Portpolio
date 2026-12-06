'use client'

import { usePathname } from 'next/navigation'
import Sidebar from './Sidebar'

/** 공개 페이지는 고정 사이드바 + 오른쪽 콘텐츠. 관리자 화면은 사이드바 없이 그대로 그립니다. */
export default function Shell({ children, footer, interests }: { children: React.ReactNode; footer: React.ReactNode; interests: string[] }) {
  const pathname = usePathname()
  if (pathname.startsWith('/admin')) {
    return (
      <>
        <main id="main">{children}</main>
        {footer}
      </>
    )
  }
  return (
    <div className="site">
      <Sidebar interests={interests} />
      <div className="content">
        <main id="main" className="content-inner">{children}</main>
        {footer}
      </div>
    </div>
  )
}
