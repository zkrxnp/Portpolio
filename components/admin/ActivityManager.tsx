'use client'

import { ACTIVITY_KINDS, type Activity } from '@/lib/activities'
import { useContentList, ListHead, RowTools } from './ContentList'

const blank = (): Activity => ({ date: '', kind: '발표', title: '' })

/** 활동 목록 편집. 위에서부터 적힌 순서 그대로 사이트에 나옵니다. */
export function ActivityManager({ initial, custom }: { initial: Activity[]; custom: boolean }) {
  const list = useContentList<Activity>('/api/admin/content/activities', initial, custom)
  const { rows, update, insert, move, remove } = list

  return (
    <>
      <ListHead
        title="활동"
        state={list}
        intro={<>위에서부터 적힌 순서대로 활동 페이지에 나옵니다. 분류에 따라 묶음이 정해지고, <b>학력</b>은 소개의 학력 및 전공에 나옵니다.</>}
      />

      <button type="button" className="btn ghost sm list-add" onClick={() => insert(0, blank())}>+ 맨 위에 추가</button>
      <ol className="content-list">
        {rows.map(({ key, value: a }, i) => (
          <li key={key} className="content-row">
            <div className="act-fields">
              <label className="field">
                <span>날짜</span>
                <input value={a.date} maxLength={40} placeholder="2026.09.30" onChange={(e) => update(i, { date: e.target.value })} />
              </label>
              <label className="field">
                <span>분류</span>
                <select value={a.kind} onChange={(e) => update(i, { kind: e.target.value as Activity['kind'] })}>
                  {ACTIVITY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </label>
              <label className="field act-title">
                <span>활동 이름</span>
                <input value={a.title} maxLength={120} onChange={(e) => update(i, { title: e.target.value })} />
              </label>
              <label className="field act-detail">
                <span>설명</span>
                <input value={a.detail ?? ''} maxLength={200} onChange={(e) => update(i, { detail: e.target.value })} />
              </label>
              <label className="field act-link">
                <span>링크</span>
                <input value={a.href ?? ''} maxLength={300} placeholder="/projects/… 또는 https://…" onChange={(e) => update(i, { href: e.target.value })} />
              </label>
            </div>
            <RowTools index={i} total={rows.length} label={a.title || '빈 항목'} move={move} remove={remove} />
          </li>
        ))}
      </ol>
      <button type="button" className="btn ghost sm list-add" onClick={() => insert(rows.length, blank())}>+ 맨 아래에 추가</button>
    </>
  )
}

export default ActivityManager
