import type { Metadata } from 'next'
import { getProjects, getProjectFacets } from '@/lib/data'
import { projectQuery, firstValues } from '@/lib/validation'
import SearchBar from '@/components/site/SearchBar'
import { PageHeader, ProjectCard } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Projects' }
export const dynamic = 'force-dynamic'

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // 잘못된 값이 URL에 들어와도 페이지는 기본값으로 보여줍니다(API는 같은 스키마로 422를 냅니다).
  const parsed = projectQuery.safeParse(firstValues(await searchParams))
  const query = parsed.success ? parsed.data : projectQuery.parse({})
  const [projects, facets] = await Promise.all([getProjects(query), getProjectFacets()])
  const filtered = Boolean(query.q || (query.category && query.category !== '전체') || query.tech || query.status)

  return (
    <>
      <PageHeader label="Projects" title="프로젝트">
        <p>팀 프로젝트와 개인 분석을 모았습니다. 각 카드에서 해결하려던 문제와 맡은 역할을 볼 수 있고, 상세 페이지에 과정과 결과를 정리했습니다.</p>
      </PageHeader>

      <div className="toolbar">
        <SearchBar
          placeholder="제목, 요약, 기술 스택으로 검색"
          filters={facets.categories}
          activeFilter={query.category || '전체'}
          filterKey="category"
          initialQuery={query.q}
        />
      </div>

      {projects.length === 0 ? (
        <p className="empty">{filtered ? '조건에 맞는 프로젝트가 없습니다.' : '아직 프로젝트가 없습니다.'}</p>
      ) : (
        <div className="grid-2">
          {projects.map((p) => <ProjectCard key={p._id} p={p} />)}
        </div>
      )}
    </>
  )
}
