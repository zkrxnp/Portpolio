import dbConnect from '@/lib/mongodb'
import { loadTemplates } from '@/lib/models/TemplateSet'
import TemplateManager from '@/components/admin/TemplateManager'
import { getAllLogCategories } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function TemplatesPage() {
  await dbConnect()
  const [{ items, custom }, categories] = await Promise.all([loadTemplates(), getAllLogCategories()])
  return <TemplateManager initial={items} custom={custom} categories={categories} />
}
