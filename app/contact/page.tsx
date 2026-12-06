import type { Metadata } from 'next'
import Guestbook from '@/components/site/Guestbook'
import { PageHeader, Section } from '@/components/site/ui'
import { ContactLinks } from '@/components/site/sections'

export const metadata: Metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <>
      <PageHeader label="Contact" title="연락">
        <p>프로젝트, 스터디, 채용 등 무엇이든 괜찮습니다. 편한 방법으로 연락 주세요. 아래 방명록에 한마디 남겨 주셔도 좋습니다.</p>
      </PageHeader>

      <ContactLinks />

      <Section title="방명록">
        <div className="card form-card"><Guestbook /></div>
      </Section>
    </>
  )
}
