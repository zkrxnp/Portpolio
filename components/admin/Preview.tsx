'use client'

import { useMemo, useRef } from 'react'
import { renderMarkdown, withSectionIds, sectionsFrom, problemFrom, excerptFrom } from '@/lib/markdown'
import type { TemplateTarget } from '@/lib/templates'
import type { Common, ProjectFields, PostFields, ProjectOption } from './Composer'

/**
 * 편집 중인 글을 방문자가 볼 상세 페이지 모양 그대로 그립니다.
 * 공개 상세 페이지(app/projects/[slug], app/research/[slug])는 서버에서 데이터를 읽어 그리므로
 * 컴포넌트를 함께 쓰지 못하고, 같은 마크업·클래스를 여기 따로 둡니다. 그쪽 모양을 바꾸면 여기도 맞춰 주세요.
 *
 * 목차 링크는 페이지 전체가 아니라 미리보기 상자 안에서만 스크롤합니다.
 */
export function Preview({
  to,
  common,
  proj,
  post,
  projects = [],
  scrollRef,
}: {
  to: TemplateTarget
  common: Common
  proj: ProjectFields
  post: PostFields
  projects?: ProjectOption[]
  /** 나란히 보기에서 편집기가 스크롤 위치를 맞출 때 씁니다. */
  scrollRef?: React.RefObject<HTMLDivElement | null>
}) {
  const own = useRef<HTMLDivElement>(null)
  const box = scrollRef ?? own
  const html = useMemo(() => (common.body.trim() ? withSectionIds(renderMarkdown(common.body)) : ''), [common.body])
  const sections = useMemo(() => sectionsFrom(common.body), [common.body])
  const title = common.title.trim() || '제목 없음'

  function jump(e: React.MouseEvent<HTMLAnchorElement>, i: number) {
    e.preventDefault()
    const root = box.current
    const target = root?.querySelector<HTMLElement>(`#sec-${i + 1}`)
    if (!root || !target) return
    root.scrollTo({ top: target.offsetTop - root.offsetTop - 16, behavior: 'smooth' })
  }

  const toc = sections.length >= 2 && (
    <nav className="toc" aria-label="목차 (미리보기)">
      <p>목차</p>
      <ol>
        {sections.map((s, i) => (
          <li key={`${s}-${i}`}><a href={`#sec-${i + 1}`} onClick={(e) => jump(e, i)}>{s}</a></li>
        ))}
      </ol>
    </nav>
  )

  const body = html ? (
    <div className="detail-body">
      {toc}
      <div className="prose b-prose" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  ) : (
    <p className="empty preview-empty">본문을 쓰면 여기에 보입니다.</p>
  )

  return (
    <div className="site-preview" ref={box} aria-label="사이트 미리보기">

      {to === 'project' ? (
        <ProjectView title={title} common={common} proj={proj} body={body} />
      ) : (
        <article className="detail-page">
          <p className="back"><span>← Research</span></p>
          <header className="page-header">
            <p className="eyebrow">{post.category}</p>
            <h1>{title}</h1>
            {(common.summary.trim() || excerptFrom(common.body)) && (
              <p className="page-desc">
                {common.summary.trim() || excerptFrom(common.body)}
                {!common.summary.trim() && <small className="preview-auto"> (본문에서 자동 생성)</small>}
              </p>
            )}
            <p className="meta mono">
              {common.published ? new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }) : '초안'}
              {' · '}{Math.max(1, Math.round(common.body.trim().split(/\s+/).filter(Boolean).length / 300))} min read
            </p>
            {post.tags.length > 0 && (
              <ul className="tags" aria-label="태그">
                {post.tags.map((t) => <li key={t}><span>#{t}</span></li>)}
              </ul>
            )}
          </header>
          {body}
          {projects.some((p) => p.published !== false && post.relatedProjectIds.includes(p._id)) && (
            <section className="section">
              <header className="section-head"><h2>관련 프로젝트</h2></header>
              <ul className="rows">
                {projects.filter((p) => p.published !== false && post.relatedProjectIds.includes(p._id)).map((p) => (
                  <li key={p._id}><span className="row-link"><span className="row-title">{p.title}</span></span></li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}
    </div>
  )
}

function ProjectView({ title, common, proj, body }: { title: string; common: Common; proj: ProjectFields; body: React.ReactNode }) {
  const problem = problemFrom(common.body)
  const links = [
    proj.links.repo && 'GitHub',
    proj.links.writeup && '라이트업',
    proj.links.demo && '데모',
  ].filter(Boolean) as string[]

  return (
    <article className="detail-page">
      <p className="back"><span>← Projects</span></p>
      <header className="page-header">
        <p className="eyebrow">{proj.category}</p>
        <h1>{title}</h1>
        <p className="page-desc">{common.summary.trim() || <span className="preview-missing">요약을 입력하세요 (목록 카드에도 보임)</span>}</p>
      </header>

      <section className="card overview" aria-label="프로젝트 개요">
        <dl className="facts">
          {proj.period && <div><dt>기간</dt><dd className="mono">{proj.period}</dd></div>}
          {proj.role && <div><dt>담당 역할</dt><dd>{proj.role}</dd></div>}
          <div><dt>상태</dt><dd>{proj.status}</dd></div>
          <div><dt>조회</dt><dd className="mono">0회</dd></div>
          {problem && <div className="wide"><dt>해결하려던 문제</dt><dd>{problem}</dd></div>}
          {proj.stack.length > 0 && (
            <div className="wide"><dt>사용 기술</dt><dd><ul className="tags">{proj.stack.map((t) => <li key={t}>{t}</li>)}</ul></dd></div>
          )}
        </dl>
        {links.length > 0 && (
          <div className="actions">{links.map((l) => <span key={l} className="btn ghost">{l} ↗</span>)}</div>
        )}
      </section>

      {body}
    </article>
  )
}

export default Preview
