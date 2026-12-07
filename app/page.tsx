import Link from 'next/link'
import { BookOpen, Mail } from 'lucide-react'
import { getPosts, getProjects } from '@/lib/data'
import { profile } from '@/lib/profile'
import { getContent } from '@/lib/models/SiteContent'
import { GitHubMark } from '@/components/site/Sidebar'
import { Section, ProjectCard, fmtDate } from '@/components/site/ui'
import { AboutContent, ActivitiesContent, SkillsContent, ContactLinks } from '@/components/site/sections'

export const dynamic = 'force-dynamic'

/**
 * 홈: 모든 구획을 한 페이지에 이어 둡니다. 왼쪽 메뉴를 누르면 해당 구획(id)으로 부드럽게 내려갑니다.
 * 각 구획의 '전체 보기'는 단독 페이지(/projects, /research, /contact …)로 갑니다.
 */
export default async function Home() {
  const [projects, posts, activities, skills, about] = await Promise.all([
    getProjects().catch(() => []),
    getPosts({ limit: 4 }).catch(() => []),
    getContent('activities'),
    getContent('skills'),
    getContent('about'),
  ])

  return (
    <>
      <header className="page-header home-hero" id="home">
        <p className="eyebrow">Home</p>
        <h1>안녕하세요,<br />{profile.name}입니다.</h1>
        <p className="page-desc">{about.intro}</p>
        <div className="actions">
          <a className="btn" href={profile.links.github} target="_blank" rel="noopener noreferrer">
            <GitHubMark />GitHub
          </a>
          <a className="btn ghost" href={profile.links.blog} target="_blank" rel="noopener noreferrer">
            <BookOpen aria-hidden />Tistory
          </a>
          <a className="btn ghost" href={`mailto:${profile.links.email}`}>
            <Mail aria-hidden />이메일
          </a>
          {profile.links.resume && (
            <a className="btn ghost" href={profile.links.resume} target="_blank" rel="noopener noreferrer">이력서</a>
          )}
        </div>
      </header>

      <Section id="about" label="About" title="소개" more={{ href: '/about', label: '페이지로 보기' }}>
        <AboutContent activities={activities} about={about} />
      </Section>

      <Section id="projects" label="Projects" title="프로젝트" more={{ href: '/projects', label: '검색·필터' }}>
        {projects.length === 0 ? (
          <p className="empty">아직 공개된 프로젝트가 없습니다.</p>
        ) : (
          <div className="grid-2">
            {projects.map((p) => <ProjectCard key={p._id} p={p} />)}
          </div>
        )}
      </Section>

      <Section id="research" label="Research" title="공부 기록" more={{ href: '/research', label: '전체 보기' }}>
        {posts.length === 0 ? (
          <p className="empty">아직 기록이 없습니다.</p>
        ) : (
          <ul className="research-list">
            {posts.map((p) => (
              <li key={p._id} className="card research-item">
                <p className="meta">
                  <span className="cat">{p.category}</span>
                  <time className="mono" dateTime={p.publishedAt ?? undefined}>{fmtDate(p.publishedAt)}</time>
                </p>
                <h3><Link href={`/research/${p.slug}`}>{p.title}</Link></h3>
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
      </Section>

      <Section id="activities" label="Activities" title="활동">
        <ActivitiesContent activities={activities} />
      </Section>

      <Section id="skills" label="Skills" title="기술">
        <SkillsContent projects={projects} groups={skills} />
      </Section>

      <Section id="contact" label="Contact" title="연락" more={{ href: '/contact', label: '방명록' }}>
        <ContactLinks />
      </Section>
    </>
  )
}
