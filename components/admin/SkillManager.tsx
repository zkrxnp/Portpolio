'use client'

import type { SkillGroup } from '@/lib/profile'
import { useContentList, ListHead, RowTools } from './ContentList'
import TagInput from './TagInput'

/** 기술 분야 편집. 분야마다 카드 하나로 기술 페이지에 나옵니다. */
export function SkillManager({ initial, custom }: { initial: SkillGroup[]; custom: boolean }) {
  const list = useContentList<SkillGroup>('/api/admin/content/skills', initial, custom)
  const { rows, update, insert, move, remove } = list

  return (
    <>
      <ListHead
        title="기술"
        state={list}
        intro={<>분야마다 카드 하나로 나옵니다. 프로젝트의 사용 기술과 이름이 같은 항목은 그 프로젝트로 자동 연결됩니다.</>}
      />

      <ol className="content-list">
        {rows.map(({ key, value: g }, i) => (
          <li key={key} className="content-row">
            <div className="skill-fields">
              <label className="field">
                <span>분야</span>
                <input value={g.title} maxLength={60} onChange={(e) => update(i, { title: e.target.value })} />
              </label>
              <label className="field">
                <span>기술</span>
                <TagInput value={g.items} onChange={(next) => update(i, { items: next })} placeholder="C, Python, x86 Assembly" />
              </label>
              <label className="field skill-note">
                <span>메모</span>
                <input value={g.note ?? ''} maxLength={200} onChange={(e) => update(i, { note: e.target.value })} />
              </label>
            </div>
            <RowTools index={i} total={rows.length} label={g.title || '빈 분야'} move={move} remove={remove} />
          </li>
        ))}
      </ol>
      <button type="button" className="btn ghost sm list-add" onClick={() => insert(rows.length, { title: '', items: [] })}>+ 분야 추가</button>
    </>
  )
}

export default SkillManager
