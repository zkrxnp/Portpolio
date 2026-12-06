import type { Metadata } from 'next'
import Link from 'next/link'
import { getPosts, getLogFacets } from '@/lib/data'
import { logQuery, firstValues } from '@/lib/validation'
import SearchBar from '@/components/site/SearchBar'
import { PageHeader, fmtDate } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Research' }
export const dynamic = 'force-dynamic'

/** Research: 공부하고 분석한 기록. 각 기록은 제목 · 설명 · 작성일 · 기술 태그를 보입니다. */
export default async function ResearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // 잘못된 값이 URL에 들어와도 페이지는 기본값으로 보여줍니다(API는 같은 스키마로 422를 냅니다).
  const parsed = logQuery.safeParse(firstValues(await searchParams))
  const query = parsed.success ? parsed.data : logQuery.parse({})
  const [posts, facets] = await Promise.all([getPosts(query), getLogFacets()])
  const filtered = Boolean(query.q || query.tag || (query.category && query.category !== '전체'))

  return (
    <>
      <PageHeader label="Research" title="공부 기록">
        <p>분석하며 정리한 것과 세미나에서 배운 것을 남깁니다.</p>
        {query.tag && (
          <p className="notice">
            <span className="mono">#{query.tag}</span> 태그만 보는 중 · <Link href="/research">태그 해제</Link>
          </p>
        )}
      </PageHeader>

      <div className="toolbar">
        <SearchBar
          placeholder="제목, 요약, 태그로 검색"
          filters={facets.categories}
          activeFilter={query.category || '전체'}
          filterKey="category"
          initialQuery={query.q}
        />
      </div>

      {posts.length === 0 ? (
        <p className="empty">{filtered ? '조건에 맞는 기록이 없습니다.' : '아직 기록이 없습니다.'}</p>
      ) : (
        <ul className="research-list">
          {posts.map((p) => (
            <li key={p._id} className="card research-item">
              <p className="meta">
                <span className="cat">{p.category}</span>
                <time className="mono" dateTime={p.publishedAt ?? undefined}>{p.publishedAt ? fmtDate(p.publishedAt) : '초안'}</time>
              </p>
              <h2><Link href={`/research/${p.slug}`}>{p.title}</Link></h2>
              {p.excerpt && <p className="card-text">{p.excerpt}</p>}
              {p.tags.length > 0 && (
                <ul className="tags" aria-label="태그">
                  {p.tags.slice(0, 6).map((t) => (
                    <li key={t}><Link href={`/research?tag=${encodeURIComponent(t)}`}>#{t}</Link></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
