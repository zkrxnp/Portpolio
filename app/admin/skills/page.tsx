import { loadContent } from '@/lib/models/SiteContent'
import SkillManager from '@/components/admin/SkillManager'

export const dynamic = 'force-dynamic'

export default async function AdminSkills() {
  const { data: items, custom } = await loadContent('skills')
  return <SkillManager initial={items} custom={custom} />
}
