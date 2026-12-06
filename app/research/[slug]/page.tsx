import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPost, getPosts } from '@/lib/data'
import { renderMarkdown, sectionsFrom, withSectionIds } from '@/lib/markdown'
import ViewCounter from '@/components/site/ViewCounter'
import { Toc, fmtDate } from '@/components/site/ui'

export const revalidate = 60

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: '찾을 수 없음' }
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.publishedAt ?? undefined,
    },
  }
}

export async function generateStaticParams() {
  try {
    const items = await getPosts({ limit: 50 })
    return items.map((p) => ({ slug: p.slug }))
  } catch {
    return []
  }
}

/** 공부 기록 상세: 분류 · 제목 · 요약 · 작성일 · 태그, 목차가 붙은 본문, 관련 프로젝트 */
export default async function PostDetail({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  const sections = sectionsFrom(post.body)
  const html = withSectionIds(renderMarkdown(post.body))

  return (
    <article className="detail-page">
      <p className="back"><Link href="/research">← Research</Link></p>

      <header className="page-header">
        <p className="eyebrow">{post.category}</p>
        <h1>{post.title}</h1>
        {post.excerpt && <p className="page-desc">{post.excerpt}</p>}
        <p className="meta mono">
          {post.publishedAt ? fmtDate(post.publishedAt) : '초안'}
          {' · '}{post.readingMinutes} min read
          {' · '}조회 <ViewCounter type="post" slug={post.slug} initial={post.views} />
        </p>
        {post.tags.length > 0 && (
          <ul className="tags" aria-label="태그">
            {post.tags.map((t) => (
              <li key={t}><Link href={`/research?tag=${encodeURIComponent(t)}`}>#{t}</Link></li>
            ))}
          </ul>
        )}
      </header>

      <div className="detail-body">
        <Toc sections={sections} />
        <div className="prose b-prose" dangerouslySetInnerHTML={{ __html: html }} />
      </div>

      {post.relatedProjects.length > 0 && (
        <section className="section">
          <header className="section-head"><h2>관련 프로젝트</h2></header>
          <ul className="rows">
            {post.relatedProjects.map((p) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}`} className="row-link">
                  <span className="row-cat">{p.category}</span>
                  <span className="row-title">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
