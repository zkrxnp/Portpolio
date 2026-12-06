import type { Metadata } from 'next'
import { profile } from '@/lib/profile'
import { PageHeader } from '@/components/site/ui'
import { AboutContent } from '@/components/site/sections'
import { getContent } from '@/lib/models/SiteContent'

export const metadata: Metadata = { title: 'About' }
export const dynamic = 'force-dynamic'

export default async function AboutPage() {
  const [activities, about] = await Promise.all([getContent('activities'), getContent('about')])
  return (
    <>
      <PageHeader label="About" title="소개">
        <p>{profile.school}에서 보안을 공부하고 있는 {profile.name}입니다.</p>
      </PageHeader>
      <AboutContent activities={activities} about={about} />
    </>
  )
}
