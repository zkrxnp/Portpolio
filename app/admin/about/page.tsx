import { loadContent } from '@/lib/models/SiteContent'
import AboutEditor from '@/components/admin/AboutEditor'

export const dynamic = 'force-dynamic'

export default async function AdminAbout() {
  const { data, custom } = await loadContent('about')
  return <AboutEditor initial={data} custom={custom} />
}
