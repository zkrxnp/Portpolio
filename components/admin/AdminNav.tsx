'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
  { href: '/admin', label: '개요' },
  { href: '/admin/write', label: '새로 쓰기' },
  { href: '/admin/projects', label: '프로젝트' },
  { href: '/admin/posts', label: '기록' },
  { href: '/admin/about', label: '소개' },
  { href: '/admin/activities', label: '활동' },
  { href: '/admin/skills', label: '기술' },
  { href: '/admin/guestbook', label: '방명록' },
  { href: '/admin/templates', label: '양식' },
]

export function AdminNav() {
  const pathname = usePathname()

  return (
    <header className="admin-bar">
      <nav className="admin-tabs" aria-label="관리 메뉴">
        {tabs.map((t) => {
          const active = t.href === '/admin' ? pathname === '/admin' : pathname.startsWith(t.href)
          return (
            <Link key={t.href} href={t.href} aria-current={active ? 'page' : undefined}>
              {t.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}

export default AdminNav
