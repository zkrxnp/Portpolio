import Link from 'next/link'
import { Mail, BookOpen, FileText } from 'lucide-react'
import { ACTIVITY_GROUPS, activitiesBy, type Activity } from '@/lib/activities'
import { profile, type SkillGroup, type AboutContent as About } from '@/lib/profile'
import type { ProjectCard } from '@/lib/data'
import { GitHubMark } from './Sidebar'

/**
 * 홈(한 페이지)과 각 단독 페이지가 함께 쓰는 본문 조각.
 * 같은 내용을 두 곳에 따로 적지 않도록 여기 한 번만 둡니다.
 */

/** 빈 줄로 나눈 문단마다 <p> 하나. 비어 있으면 '작성 예정'. */
function Text({ text }: { text: string }) {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  if (paras.length === 0) return <p className="todo">작성 예정</p>
  return <>{paras.map((p, i) => <p key={i} className="prose-text">{p}</p>)}</>
}

function SectionText({ s }: { s: { title: string; text: string } }) {
  return (
    <div className="sub">
      <h3>{s.title}</h3>
      <Text text={s.text} />
    </div>
  )
}

/** About: 학력·전공 · 첫 소개 항목(계기) · 관심 분야 · 나머지 소개 항목(목표 …) */
export function AboutContent({ activities, about }: { activities: Activity[]; about: About }) {
  const education = activities.filter((a) => a.kind === '학력')
  const [first, ...rest] = about.sections
  return (
    <div className="groups">
      <div className="sub">
        <h3>학력 및 전공</h3>
        <dl className="facts">
          <div><dt>학교</dt><dd>{profile.school}</dd></div>
          {education.map((e) => (
            <div key={e.title}><dt className="mono">{e.date}</dt><dd>{e.title}</dd></div>
          ))}
        </dl>
      </div>
      {first && <SectionText s={first} />}
      {about.interests.length > 0 && (
        <div className="sub">
          <h3>관심 분야</h3>
          <ul className="kw-list">
            {about.interests.map((k) => <li key={k}>{k}</li>)}
          </ul>
        </div>
      )}
      {rest.map((s, i) => <SectionText key={`${i}:${s.title}`} s={s} />)}
    </div>
  )
}

/** Activities: 분류별 날짜 | 내용 목록 */
export function ActivitiesContent({ activities }: { activities: Activity[] }) {
  return (
    <div className="groups">
      {ACTIVITY_GROUPS.map((g) => {
        const items = activitiesBy(activities, g.kinds)
        if (items.length === 0) return null
        return (
          <div key={g.title} className="sub">
            <h3>{g.title}</h3>
            <ul className="timeline">
              {items.map((a, i) => (
                <li key={`${a.title}-${i}`}>
                  <time className="mono">{a.date || '—'}</time>
                  <div>
                    <p className="tl-title">
                      {a.href ? <Link href={a.href}>{a.title}</Link> : a.title}
                      <span className="tl-kind">{a.kind}</span>
                    </p>
                    {a.detail && <p className="tl-detail">{a.detail}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/** Skills: 분야별 카드. 프로젝트 스택에 있는 기술은 그 프로젝트로 연결합니다. */
export function SkillsContent({ projects, groups }: { projects: ProjectCard[]; groups: SkillGroup[] }) {
  const usedIn = (skill: string) =>
    projects.filter((p) => p.stack.some((s) => s.toLowerCase() === skill.toLowerCase()))
  return (
    <div className="grid-2">
      {groups.map((g) => (
        <section key={g.title} className="card skill-card">
          <h3>{g.title}</h3>
          <ul>
            {g.items.map((item) => {
              const used = usedIn(item)
              return (
                <li key={item}>
                  <span className="mono skill-name">{item}</span>
                  {used.length > 0 && (
                    <span className="skill-used">
                      {used.map((p, i) => (
                        <span key={p._id}>{i > 0 && ', '}<Link href={`/projects/${p.slug}`}>{p.title}</Link></span>
                      ))}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          {g.note && <p className="card-note">{g.note}</p>}
        </section>
      ))}
    </div>
  )
}

/** Contact: GitHub · 이메일 · 이력서 · Tistory 카드 */
export function ContactLinks() {
  const { github, email, blog, resume } = profile.links
  return (
    <ul className="grid-2 plain contact-cards">
      <li>
        <a className="card contact-card" href={github} target="_blank" rel="noopener noreferrer">
          <GitHubMark /><span><strong>GitHub</strong><span className="mono">github.com/{profile.handle}</span></span>
        </a>
      </li>
      <li>
        <a className="card contact-card" href={`mailto:${email}`}>
          <Mail aria-hidden /><span><strong>이메일</strong><span className="mono">{email}</span></span>
        </a>
      </li>
      <li>
        {resume ? (
          <a className="card contact-card" href={resume} target="_blank" rel="noopener noreferrer">
            <FileText aria-hidden /><span><strong>이력서</strong><span>PDF 열기</span></span>
          </a>
        ) : (
          <div className="card contact-card is-disabled" aria-disabled="true">
            <FileText aria-hidden /><span><strong>이력서</strong><span>준비 중</span></span>
          </div>
        )}
      </li>
      <li>
        <a className="card contact-card" href={blog} target="_blank" rel="noopener noreferrer">
          <BookOpen aria-hidden /><span><strong>Tistory</strong><span className="mono">hjstu.tistory.com</span></span>
        </a>
      </li>
    </ul>
  )
}
