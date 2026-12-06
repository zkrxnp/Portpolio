import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import { loadTemplates } from '@/lib/models/TemplateSet'
import { getAllLogCategories } from '@/lib/data'
import Composer from '@/components/admin/Composer'
import { firstParam } from '@/lib/http'

export const dynamic = 'force-dynamic'

/** 새로 쓰기: 프로젝트와 공부 기록을 한 화면에서. ?to=project|post로 처음 위치를 고를 수 있습니다. */
export default async function WritePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const to = firstParam((await searchParams).to) === 'project' ? 'project' : 'post'
  await dbConnect()
  const [projects, { items }, categories] = await Promise.all([
    Project.find({}).select('title published').sort({ order: 1, createdAt: -1 }).lean(),
    loadTemplates(),
    getAllLogCategories(),
  ])
  return (
    <Composer
      mode="create"
      to={to}
      templates={items}
      categories={categories}
      projects={projects.map((p) => ({ _id: String(p._id), title: String(p.title), published: Boolean(p.published) }))}
    />
  )
}
