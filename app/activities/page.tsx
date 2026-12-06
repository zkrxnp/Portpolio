import type { Metadata } from 'next'
import { PageHeader } from '@/components/site/ui'
import { ActivitiesContent } from '@/components/site/sections'
import { getContent } from '@/lib/models/SiteContent'

export const metadata: Metadata = { title: 'Activities' }
export const dynamic = 'force-dynamic'

export default async function ActivitiesPage() {
  const activities = await getContent('activities')
  return (
    <>
      <PageHeader label="Activities" title="활동">
        <p>참가한 세미나, 발표, 팀 프로젝트, 교육과 대회 기록입니다.</p>
      </PageHeader>
      <ActivitiesContent activities={activities} />
    </>
  )
}
