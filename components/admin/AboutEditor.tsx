'use client'

import { useRef, useState } from 'react'
import type { AboutContent, AboutSection } from '@/lib/profile'
import { ListHead, RowTools } from './ContentList'
import TagInput from './TagInput'

type Row = { key: number; value: AboutSection }

/** 소개 글 편집: 홈 첫 화면 소개, 관심 분야, 소개 항목. 화면에서 고친 뒤 한 번에 저장합니다. */
export function AboutEditor({ initial, custom: initialCustom }: { initial: AboutContent; custom: boolean }) {
  const seq = useRef(0)
  const wrap = (list: AboutSection[]): Row[] => list.map((value) => ({ key: ++seq.current, value }))

  const [intro, setIntro] = useState(initial.intro)
  const [interests, setInterests] = useState(initial.interests)
  // 저장·되돌리기 뒤 관심 분야 입력칸이 새 값으로 다시 그려지도록 바꾸는 값
  const [tagKey, setTagKey] = useState(0)
  const [rows, setRows] = useState(() => wrap(initial.sections))
  const [custom, setCustom] = useState(initialCustom)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  function touch() {
    setDirty(true)
    setMsg(null)
  }
  function setRowsDirty(next: (list: Row[]) => Row[]) {
    setRows(next)
    touch()
  }
  const update = (i: number, patch: Partial<AboutSection>) =>
    setRowsDirty((list) => list.map((r, j) => (j === i ? { ...r, value: { ...r.value, ...patch } } : r)))
  const remove = (i: number) => setRowsDirty((list) => list.filter((_, j) => j !== i))
  const move = (i: number, dir: -1 | 1) =>
    setRowsDirty((list) => {
      const j = i + dir
      if (j < 0 || j >= list.length) return list
      const next = [...list]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  function apply(data: AboutContent) {
    setIntro(data.intro)
    setInterests(data.interests)
    setTagKey((k) => k + 1)
    setRows(wrap(data.sections))
  }

  async function send(method: 'PUT' | 'DELETE') {
    if (method === 'DELETE' && !window.confirm('저장한 소개 글을 지우고 처음 기본 글로 되돌릴까요?')) return
    setBusy(true)
    setMsg(null)
    const body: AboutContent = { intro, interests, sections: rows.map((r) => r.value) }
    const res = await fetch('/api/admin/content/about', {
      method,
      headers: { 'content-type': 'application/json' },
      body: method === 'PUT' ? JSON.stringify(body) : undefined,
    }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(false)
    if (!res?.ok) {
      const first = Array.isArray(data.issues) ? data.issues[0] : null
      const n = /^sections\.(\d+)/.exec(String(first?.path ?? ''))?.[1]
      const where = n ? `소개 항목 ${Number(n) + 1}번: ` : ''
      setMsg({ ok: false, text: first?.message ? where + first.message : data.error || '저장하지 못했습니다.' })
      return
    }
    apply(data.data)
    setCustom(Boolean(data.custom))
    setDirty(false)
    setMsg({ ok: true, text: method === 'PUT' ? '저장했습니다. 사이트에 바로 반영됩니다.' : '기본 글로 되돌렸습니다.' })
  }

  return (
    <>
      <ListHead
        title="소개"
        state={{ custom, dirty, busy, msg, send }}
        intro={<>홈 첫 화면 소개, 사이드바와 소개에 나오는 관심 분야, 소개 페이지의 글을 고칩니다. 글을 비워 두면 &lsquo;작성 예정&rsquo;으로 나옵니다.</>}
      />

      <div className="content-list">
        <div className="content-row about-row">
          <div className="about-fields">
            <label className="field">
              <span>홈 소개</span>
              <textarea className="body-area about-text" rows={4} maxLength={600} value={intro} onChange={(e) => { setIntro(e.target.value); touch() }} />
            </label>
            <label className="field">
              <span>관심 분야</span>
              <TagInput key={tagKey} value={interests} onChange={(next) => { setInterests(next); touch() }} placeholder="리버싱, 시스템 해킹" />
            </label>
          </div>
        </div>
      </div>

      <h2 className="about-sub">소개 항목</h2>
      <ol className="content-list">
        {rows.map(({ key, value: s }, i) => (
          <li key={key} className="content-row">
            <div className="about-fields">
              <label className="field">
                <span>제목</span>
                <input value={s.title} maxLength={40} onChange={(e) => update(i, { title: e.target.value })} />
              </label>
              <label className="field">
                <span>글</span>
                <textarea className="body-area about-text" rows={5} maxLength={3000} value={s.text} onChange={(e) => update(i, { text: e.target.value })} />
              </label>
            </div>
            <RowTools index={i} total={rows.length} label={s.title || '빈 항목'} move={move} remove={remove} />
          </li>
        ))}
      </ol>
      <button type="button" className="btn ghost sm list-add" onClick={() => setRowsDirty((list) => [...list, { key: ++seq.current, value: { title: '', text: '' } }])}>
        + 항목 추가
      </button>
    </>
  )
}

export default AboutEditor
