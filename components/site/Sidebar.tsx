'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Menu, X, Mail, BookOpen } from 'lucide-react'
import { profile } from '@/lib/profile'

/** 메뉴: id는 홈 안의 구획 id, page는 단독 페이지 경로(그 아래 페이지에 있을 때 켜짐). */
export const NAV = [
  { id: 'home', label: 'Home', page: '' },
  { id: 'about', label: 'About', page: '/about' },
  { id: 'projects', label: 'Projects', page: '/projects' },
  { id: 'research', label: 'Research', page: '/research' },
  { id: 'activities', label: 'Activities', page: '/activities' },
  { id: 'skills', label: 'Skills', page: '/skills' },
  { id: 'contact', label: 'Contact', page: '/contact' },
]

const hrefOf = (id: string) => (id === 'home' ? '/' : `/#${id}`)

function smoothTo(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
  if (id === 'home') window.scrollTo({ top: 0, behavior })
  else document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' })
  // 주소에도 남겨 새로고침·공유 시 같은 자리로 옵니다(기록은 쌓지 않음).
  history.replaceState(history.state, '', hrefOf(id))
}

/**
 * 왼쪽 고정 사이드바. 넓은 화면에서는 항상 보이고,
 * 좁은 화면(≤ 900px)에서는 위쪽 막대의 햄버거 버튼으로 엽니다.
 *
 * 홈에서는 메뉴를 누르면 해당 구획으로 부드럽게 내려가고, 지금 보고 있는 구획이 켜집니다.
 * 다른 페이지에서는 홈의 그 구획(/#id)으로 이동합니다.
 */
export default function Sidebar({ interests }: { interests: string[] }) {
  const pathname = usePathname()
  const onHome = pathname === '/'
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')

  // 페이지를 옮기면 모바일 메뉴를 닫습니다.
  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // 홈: 지금 보고 있는 구획을 켭니다. 제목이 화면 위쪽 35% 선을 지난 마지막 구획이 현재 위치입니다.
  // 다른 페이지에서 /#skills로 들어온 경우에도 첫 계산에서 바로 맞춰집니다.
  useEffect(() => {
    if (!onHome) return
    const update = () => {
      const doc = document.documentElement
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        // 맨 아래: 마지막 구획(연락)은 짧아서 기준선에 닿지 못할 수 있습니다.
        setActive(NAV[NAV.length - 1].id)
        return
      }
      const line = window.innerHeight * 0.35
      let current = 'home'
      for (const n of NAV) {
        const el = document.getElementById(n.id)
        if (el && el.getBoundingClientRect().top <= line) current = n.id
      }
      setActive(current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [onHome])

  const isCurrent = (n: (typeof NAV)[number]) =>
    onHome ? active === n.id : !!n.page && (pathname === n.page || pathname.startsWith(n.page + '/'))

  const onNav = (e: React.MouseEvent, id: string) => {
    if (!onHome || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    setOpen(false)
    setActive(id)
    smoothTo(id)
  }

  return (
    <>
      <div className="sb-bar">
        <Link href="/" className="sb-logo" onClick={(e) => onNav(e, 'home')}>{profile.handle}<span>.</span></Link>
        <button
          type="button"
          className="sb-toggle"
          aria-label={open ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && <div className="sb-scrim" onClick={() => setOpen(false)} aria-hidden />}

      <aside id="sidebar" className="sb" data-open={open || undefined}>
        <Link href="/" className="sb-logo sb-logo-top" onClick={(e) => onNav(e, 'home')}>{profile.handle}<span>.</span></Link>

        <div className="sb-profile">
          {profile.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="sb-avatar" src={profile.avatar} alt={`${profile.name} 프로필 사진`} />
          ) : (
            <span className="sb-avatar" aria-hidden>{profile.name.slice(0, 1)}</span>
          )}
          <strong className="sb-name">{profile.name}</strong>
          <span className="sb-role">{profile.role}</span>
          <ul className="sb-tags" aria-label="관심 분야">
            {interests.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </div>

        <nav className="sb-nav" aria-label="주요 메뉴">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <Link
                  href={hrefOf(n.id)}
                  onClick={(e) => onNav(e, n.id)}
                  aria-current={isCurrent(n) ? (onHome ? 'location' : 'page') : undefined}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sb-foot">
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer"><GitHubMark />GitHub</a>
          <a href={profile.links.blog} target="_blank" rel="noopener noreferrer"><BookOpen aria-hidden />Tistory</a>
          <a href={`mailto:${profile.links.email}`}><Mail aria-hidden />{profile.links.email}</a>
        </div>
      </aside>
    </>
  )
}

/** lucide에는 브랜드 아이콘이 없어 GitHub 마크만 직접 그립니다. */
export function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}
