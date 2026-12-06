import Link from 'next/link'
import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import RowActions from '@/components/admin/RowActions'
import PublishToggle from '@/components/admin/PublishToggle'

export const dynamic = 'force-dynamic'

export default async function AdminProjects() {
  await dbConnect()
  const items = await Project.find({}).select('-body').sort({ featured: -1, order: 1, createdAt: -1 }).lean()

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">프로젝트</h1>
        <Link className="btn" href="/admin/write?to=project">새로 쓰기</Link>
      </div>

      {items.length === 0 ? (
        <p className="empty">아직 프로젝트가 없습니다. 「새로 쓰기」를 눌러 첫 항목을 만드세요.</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>제목</th><th>분야</th><th>공개</th><th className="ta-r">조회</th><th></th></tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={String(p._id)}>
                <td>
                  <Link href={`/admin/projects/${p._id}`}>{p.title}</Link>
                  {p.featured && <span className="tag">고정</span>}
                  {p.createdAt && <small className="meta-date num">{new Date(p.createdAt).toLocaleDateString('ko-KR')}</small>}
                </td>
                <td>{p.category}</td>
                <td>
                  <PublishToggle endpoint={`/api/admin/projects/${p._id}`} published={Boolean(p.published)} />
                </td>
                <td className="ta-r num">{(p.views ?? 0).toLocaleString('ko-KR')}</td>
                <td className="ta-r">
                  <RowActions endpoint={`/api/admin/projects/${p._id}`} label={p.title} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
