import Link from 'next/link'
import type { ProjectCard as Project } from '@/lib/data'

/** 페이지 머리: 작은 영문 라벨(메뉴 이름) · 제목 · 설명 */
export function PageHeader({ label, title, children }: { label: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="page-header">
      <p className="eyebrow">{label}</p>
      <h1>{title}</h1>
      {children && <div className="page-desc">{children}</div>}
    </header>
  )
}

/** 페이지 안의 구획: 제목과 오른쪽 '전체 보기' 같은 링크 */
export function Section({ title, label, more, children, id }: { title: string; label?: string; more?: { href: string; label: string }; children: React.ReactNode; id?: string }) {
  return (
    <section className="section" id={id} aria-labelledby={id ? `${id}-title` : undefined}>
      {label && <p className="eyebrow section-label">{label}</p>}
      <header className="section-head">
        <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
        {more && <Link href={more.href} className="more">{more.label} →</Link>}
      </header>
      {children}
    </section>
  )
}

/** 기술 이름 칩(JetBrains Mono) */
export function Tags({ items, label }: { items: string[]; label?: string }) {
  if (items.length === 0) return null
  return (
    <ul className="tags" aria-label={label}>
      {items.map((t) => <li key={t}>{t}</li>)}
    </ul>
  )
}

/** 프로젝트 카드: 이름 · 설명 · 해결하려던 문제 · 역할 · 기술 · GitHub · 상세 보기 */
export function ProjectCard({ p }: { p: Project }) {
  return (
    <article className="card project-card">
      <p className="meta">{[p.category, p.period].filter(Boolean).join(' · ')}</p>
      <h3><Link href={`/projects/${p.slug}`}>{p.title}</Link></h3>
      <p className="card-text">{p.summary}</p>
      <dl className="card-facts">
        {p.problem && (
          <div>
            <dt>해결하려던 문제</dt>
            <dd>{p.problem}</dd>
          </div>
        )}
        {p.role && (
          <div>
            <dt>담당 역할</dt>
            <dd>{p.role}</dd>
          </div>
        )}
      </dl>
      <Tags items={p.stack.slice(0, 6)} label="사용 기술" />
      <div className="card-actions">
        {p.githubUrl && (
          <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        )}
        <Link href={`/projects/${p.slug}`} className="primary">상세 보기 →</Link>
      </div>
    </article>
  )
}

/** 목차: 본문 ## 제목으로 만든 링크(withSectionIds가 붙인 id로 이동) */
export function Toc({ sections }: { sections: string[] }) {
  if (sections.length < 2) return null
  return (
    <nav className="toc" aria-label="목차">
      <p>목차</p>
      <ol>
        {sections.map((s, i) => (
          <li key={`${s}-${i}`}><a href={`#sec-${i + 1}`}>{s}</a></li>
        ))}
      </ol>
    </nav>
  )
}

export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }) : ''
