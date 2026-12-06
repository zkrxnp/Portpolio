import { loadContent } from '@/lib/models/SiteContent'
import ActivityManager from '@/components/admin/ActivityManager'

export const dynamic = 'force-dynamic'

export default async function AdminActivities() {
  const { data: items, custom } = await loadContent('activities')
  return <ActivityManager initial={items} custom={custom} />
}
