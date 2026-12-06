import { notFound, redirect } from 'next/navigation'
import { isValidObjectId } from 'mongoose'
import dbConnect from '@/lib/mongodb'
import Post from '@/lib/models/Post'
import Project from '@/lib/models/Project'
import { loadTemplates } from '@/lib/models/TemplateSet'
import { getAllLogCategories } from '@/lib/data'
import Composer from '@/components/admin/Composer'

export const dynamic = 'force-dynamic'

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // 예전 주소(/admin/posts/new)는 새로 쓰기 화면으로 보냅니다.
  if (id === 'new') redirect('/admin/write?to=post')
  if (!isValidObjectId(id)) notFound()

  await dbConnect()
  const [doc, projects, { items }, categories] = await Promise.all([
    Post.findById(id).lean(),
    Project.find({}).select('title published').sort({ order: 1, createdAt: -1 }).lean(),
    loadTemplates(),
    getAllLogCategories(),
  ])
  if (!doc) notFound()

  return (
    <Composer
      mode="edit"
      id={String(doc._id)}
      to="post"
      templates={items}
      categories={categories}
      projects={projects.map((p) => ({ _id: String(p._id), title: String(p.title), published: Boolean(p.published) }))}
      common={{ title: doc.title, slug: doc.slug, summary: doc.excerpt ?? '', body: doc.body ?? '', published: Boolean(doc.published) }}
      post={{
        category: doc.category ?? '기타',
        tags: doc.tags ?? [],
        relatedProjectIds: (doc.relatedProjectIds ?? []).map(String),
      }}
    />
  )
}
