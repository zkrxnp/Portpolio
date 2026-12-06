import type { Metadata } from 'next'
import { getProjects } from '@/lib/data'
import { PageHeader } from '@/components/site/ui'
import { SkillsContent } from '@/components/site/sections'
import { getContent } from '@/lib/models/SiteContent'

export const metadata: Metadata = { title: 'Skills' }
export const dynamic = 'force-dynamic'

export default async function SkillsPage() {
  const [projects, groups] = await Promise.all([getProjects().catch(() => []), getContent('skills')])
  return (
    <>
      <PageHeader label="Skills" title="기술">
        <p>분야별로 다뤄 본 언어와 도구입니다. 프로젝트에서 쓴 기술은 해당 프로젝트로 연결됩니다.</p>
      </PageHeader>
      <SkillsContent projects={projects} groups={groups} />
    </>
  )
}
