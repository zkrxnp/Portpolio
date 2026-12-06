import { notFound, redirect } from 'next/navigation'
import { isValidObjectId } from 'mongoose'
import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import { loadTemplates } from '@/lib/models/TemplateSet'
import Composer from '@/components/admin/Composer'

export const dynamic = 'force-dynamic'

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // 예전 주소(/admin/projects/new)는 새로 쓰기 화면으로 보냅니다.
  if (id === 'new') redirect('/admin/write?to=project')
  if (!isValidObjectId(id)) notFound()

  await dbConnect()
  const [doc, { items }] = await Promise.all([Project.findById(id).lean(), loadTemplates()])
  if (!doc) notFound()

  return (
    <Composer
      mode="edit"
      id={String(doc._id)}
      to="project"
      templates={items}
      common={{ title: doc.title, slug: doc.slug, summary: doc.summary, body: doc.body ?? '', published: Boolean(doc.published) }}
      project={{
        category: doc.category,
        status: doc.status ?? '완료',
        visual: doc.visual ?? 'none',
        thumbnail: doc.thumbnail ?? '',
        period: doc.period ?? '',
        role: doc.role ?? '',
        stack: doc.stack ?? [],
        links: { repo: doc.links?.repo ?? '', writeup: doc.links?.writeup ?? '', demo: doc.links?.demo ?? '' },
        featured: Boolean(doc.featured),
        order: doc.order ?? 0,
      }}
    />
  )
}
