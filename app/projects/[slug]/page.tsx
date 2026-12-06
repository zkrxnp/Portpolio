import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProject, getProjects } from '@/lib/data'
import { renderMarkdown, sectionsFrom, withSectionIds } from '@/lib/markdown'
import ViewCounter from '@/components/site/ViewCounter'
import { Tags, Toc, fmtDate } from '@/components/site/ui'

export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return { title: '찾을 수 없음' }
  return {
    title: project.title,
    description: project.summary,
    openGraph: { title: project.title, description: project.summary, type: 'article' },
  }
}

export async function generateStaticParams() {
  try {
    const items = await getProjects({ limit: 50 })
    return items.map((p) => ({ slug: p.slug }))
  } catch {
    // 빌드 시점에 DB가 없어도 빌드는 통과해야 합니다.
    return []
  }
}

/**
 * 프로젝트 상세: 개요(요약·기간·역할·기술·링크)와 해결하려던 문제를 먼저 보이고,
 * 본문(설계·구현 · 문제 해결 · 결과와 배운 점)은 ## 제목으로 목차를 만들어 붙입니다.
 */
export default async function ProjectDetail({ params }: Props) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  const sections = sectionsFrom(project.body)
  const html = project.body ? withSectionIds(renderMarkdown(project.body)) : ''
  const links = [
    project.links.repo && { href: project.links.repo, label: 'GitHub' },
    project.links.writeup && { href: project.links.writeup, label: '라이트업' },
    project.links.demo && { href: project.links.demo, label: '데모' },
  ].filter(Boolean) as { href: string; label: string }[]

  return (
    <article className="detail-page">
      <p className="back"><Link href="/projects">← Projects</Link></p>

      <header className="page-header">
        <p className="eyebrow">{project.category}</p>
        <h1>{project.title}</h1>
        <p className="page-desc">{project.summary}</p>
      </header>

      <section className="card overview" aria-label="프로젝트 개요">
        <dl className="facts">
          {project.period && <div><dt>기간</dt><dd className="mono">{project.period}</dd></div>}
          {project.role && <div><dt>담당 역할</dt><dd>{project.role}</dd></div>}
          <div><dt>상태</dt><dd>{project.status}</dd></div>
          <div><dt>조회</dt><dd className="mono"><ViewCounter type="project" slug={project.slug} initial={project.views} /></dd></div>
          {project.problem && <div className="wide"><dt>해결하려던 문제</dt><dd>{project.problem}</dd></div>}
          {project.stack.length > 0 && <div className="wide"><dt>사용 기술</dt><dd><Tags items={project.stack} /></dd></div>}
        </dl>
        {links.length > 0 && (
          <div className="actions">
            {links.map((l) => (
              <a key={l.href} className="btn ghost" href={l.href} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>
            ))}
          </div>
        )}
      </section>

      {html && (
        <div className="detail-body">
          <Toc sections={sections} />
          <div className="prose b-prose" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      )}

      {project.relatedLogs.length > 0 && (
        <section className="section">
          <header className="section-head"><h2>관련 공부 기록</h2></header>
          <ul className="rows">
            {project.relatedLogs.map((l) => (
              <li key={l.slug}>
                <Link href={`/research/${l.slug}`} className="row-link">
                  <time className="mono">{fmtDate(l.publishedAt)}</time>
                  <span className="row-title">{l.title}</span>
                  <span className="row-cat">{l.category}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
