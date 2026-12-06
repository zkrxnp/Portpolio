import Link from 'next/link'
import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import Post from '@/lib/models/Post'
import Guestbook from '@/lib/models/Guestbook'
import { ViewDaily } from '@/lib/models/View'
import { lastDays } from '@/lib/views'

export const dynamic = 'force-dynamic'

type Top = { type: 'project' | 'post'; title: string; slug: string; views: number }

export default async function AdminHome() {
  await dbConnect()
  const days = lastDays(14)

  const [projects, drafts, posts, postDrafts, guestbook, topProjects, topPosts, totals, daily, topWeek] = await Promise.all([
    Project.countDocuments({ published: true }),
    Project.countDocuments({ published: false }),
    Post.countDocuments({ published: true }),
    Post.countDocuments({ published: false }),
    Guestbook.countDocuments({}),
    Project.find({ published: true }).select('title slug views').sort({ views: -1 }).limit(5).lean(),
    Post.find({ published: true }).select('title slug views').sort({ views: -1 }).limit(5).lean(),
    Promise.all([
      Project.aggregate<{ total: number }>([{ $group: { _id: null, total: { $sum: '$views' } } }]),
      Post.aggregate<{ total: number }>([{ $group: { _id: null, total: { $sum: '$views' } } }]),
    ]),
    ViewDaily.aggregate<{ _id: string; n: number }>([
      { $match: { day: { $gte: days[0] } } },
      { $group: { _id: '$day', n: { $sum: '$count' } } },
    ]),
    ViewDaily.aggregate<{ _id: { type: string; slug: string }; n: number }>([
      { $match: { day: { $gte: days[7] } } },
      { $group: { _id: { type: '$type', slug: '$slug' }, n: { $sum: '$count' } } },
      { $sort: { n: -1 } },
      { $limit: 5 },
    ]),
  ])

  const byDay = new Map(daily.map((d) => [d._id, d.n]))
  const series = days.map((d) => ({ day: d, n: byDay.get(d) ?? 0 }))
  const max = Math.max(1, ...series.map((s) => s.n))
  const today = series.at(-1)?.n ?? 0
  const week = series.slice(-7).reduce((a, s) => a + s.n, 0)
  const total = (totals[0][0]?.total ?? 0) + (totals[1][0]?.total ?? 0)

  const top: Top[] = [
    ...topProjects.map((p) => ({ type: 'project' as const, title: p.title, slug: p.slug, views: p.views ?? 0 })),
    ...topPosts.map((p) => ({ type: 'post' as const, title: p.title, slug: p.slug, views: p.views ?? 0 })),
  ].filter((t) => t.views > 0).sort((a, b) => b.views - a.views).slice(0, 5)

  // 최근 7일 인기 글의 제목을 한 번에 찾아 붙입니다.
  const weekTitles = new Map<string, string>()
  const wp = topWeek.filter((t) => t._id.type === 'project').map((t) => t._id.slug)
  const wq = topWeek.filter((t) => t._id.type === 'post').map((t) => t._id.slug)
  const [wpDocs, wqDocs] = await Promise.all([
    wp.length ? Project.find({ slug: { $in: wp } }).select('title slug').lean() : [],
    wq.length ? Post.find({ slug: { $in: wq } }).select('title slug').lean() : [],
  ])
  wpDocs.forEach((d) => weekTitles.set(`project:${d.slug}`, d.title))
  wqDocs.forEach((d) => weekTitles.set(`post:${d.slug}`, d.title))

  const stats = [
    { label: '오늘 조회', value: today, sub: '한국 시간 자정 기준', href: '/admin' },
    { label: '최근 7일 조회', value: week, sub: `누적 ${total.toLocaleString('ko-KR')}`, href: '/admin' },
    { label: '공개 프로젝트', value: projects, sub: drafts ? `비공개 ${drafts}` : '비공개 없음', href: '/admin/projects' },
    { label: '공개 기록', value: posts, sub: postDrafts ? `비공개 ${postDrafts}` : '비공개 없음', href: '/admin/posts' },
    { label: '방명록', value: guestbook, sub: '전체 메시지', href: '/admin/guestbook' },
  ]

  const href = (t: { type: string; slug: string }) => `/${t.type === 'project' ? 'projects' : 'research'}/${t.slug}`
  const md = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8))}`

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">개요</h1>
        <div className="quick">
          <Link className="btn" href="/admin/write">새로 쓰기</Link>
          <Link className="btn ghost" href="/" target="_blank">사이트 보기</Link>
        </div>
      </div>

      <div className="stat-row">
        {stats.map((s) => (
          <Link className="stat" key={s.label} href={s.href}>
            <span className="stat-label">{s.label}</span>
            <strong className="stat-value num">{s.value.toLocaleString('ko-KR')}</strong>
            <span className="stat-sub">{s.sub}</span>
          </Link>
        ))}
      </div>

      <section className="panel">
        <h2>최근 14일 조회</h2>
        <p className="side-note">같은 방문자가 같은 글을 하루에 여러 번 열어도 1회로 셉니다. 봇과 관리자 본인의 조회는 빠집니다.</p>
        <ol className="view-chart" aria-label="일별 조회수">
          {series.map((s) => (
            <li key={s.day} title={`${s.day}: ${s.n}회`}>
              <span className="vc-n num">{s.n || ''}</span>
              <span className="vc-bar" style={{ height: `${Math.round((s.n / max) * 100)}%` }} />
              <span className="vc-d num">{md(s.day)}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="panel-pair">
        <section className="panel">
          <h2>최근 7일 많이 본 글</h2>
          {topWeek.length === 0 ? (
            <p className="empty">아직 기록이 없습니다. 방문자가 생기면 여기에 쌓입니다.</p>
          ) : (
            <ol className="rank">
              {topWeek.map((t, i) => (
                <li key={`${t._id.type}:${t._id.slug}`}>
                  <span className="rank-n num">{String(i + 1).padStart(2, '0')}</span>
                  <Link href={href(t._id)}>{weekTitles.get(`${t._id.type}:${t._id.slug}`) ?? t._id.slug}</Link>
                  <span className="rank-v num">{t.n.toLocaleString('ko-KR')}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="panel">
          <h2>누적 많이 본 글</h2>
          {top.length === 0 ? (
            <p className="empty">아직 조회 기록이 없습니다.</p>
          ) : (
            <ol className="rank">
              {top.map((t, i) => (
                <li key={`${t.type}:${t.slug}`}>
                  <span className="rank-n num">{String(i + 1).padStart(2, '0')}</span>
                  <Link href={href(t)}>{t.title}<small className="rank-type">{t.type === 'project' ? '프로젝트' : '기록'}</small></Link>
                  <span className="rank-v num">{t.views.toLocaleString('ko-KR')}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  )
}
