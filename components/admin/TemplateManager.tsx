'use client'

import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { sectionsFrom } from '@/lib/markdown'
import { TARGET_LABEL, type TemplateTarget, type WritingTemplate } from '@/lib/templates'

/**
 * 글 양식 편집. 목록 전체를 화면에서 고친 뒤 한 번에 저장합니다.
 * 저장 전에는 서버에 아무것도 바뀌지 않으므로, 실수하면 새로고침으로 되돌릴 수 있습니다.
 */
export function TemplateManager({ initial, custom: initialCustom, categories }: { initial: WritingTemplate[]; custom: boolean; categories: string[] }) {
  const [items, setItems] = useState(initial)
  const [custom, setCustom] = useState(initialCustom)
  const [openId, setOpenId] = useState(initial[0]?.id ?? '')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const current = items.find((t) => t.id === openId)
  const outline = useMemo(() => (current ? sectionsFrom(current.body) : []), [current])

  function update(id: string, patch: Partial<WritingTemplate>) {
    setItems((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)))
    setDirty(true)
    setMsg(null)
  }

  function add(target: TemplateTarget) {
    const id = `${target}-${Date.now().toString(36)}`
    const t: WritingTemplate = { id, name: '새 양식', target, category: '', description: '', body: '## 개요\n\n## 본문\n\n## 정리\n' }
    setItems((list) => [...list, t])
    setOpenId(id)
    setDirty(true)
  }

  function remove(id: string) {
    const t = items.find((x) => x.id === id)
    if (!t || !window.confirm(`'${t.name}' 양식을 목록에서 뺄까요? 저장해야 반영됩니다.`)) return
    const rest = items.filter((x) => x.id !== id)
    setItems(rest)
    setOpenId(rest[0]?.id ?? '')
    setDirty(true)
  }

  function move(id: string, dir: -1 | 1) {
    setItems((list) => {
      const i = list.findIndex((t) => t.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return list
      const next = [...list]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
    setDirty(true)
  }

  async function send(method: 'PUT' | 'DELETE') {
    if (method === 'DELETE' && !window.confirm('저장한 양식을 지우고 기본 양식으로 되돌릴까요?')) return
    setBusy(true)
    setMsg(null)
    const res = await fetch('/api/admin/templates', {
      method,
      headers: { 'content-type': 'application/json' },
      body: method === 'PUT' ? JSON.stringify({ items }) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      const issue = Array.isArray(data.issues) && data.issues[0]?.message
      setMsg({ ok: false, text: issue || data.error || '저장하지 못했습니다.' })
      return
    }
    setItems(data.items)
    setCustom(Boolean(data.custom))
    setDirty(false)
    if (!data.items.some((t: WritingTemplate) => t.id === openId)) setOpenId(data.items[0]?.id ?? '')
    setMsg({ ok: true, text: method === 'PUT' ? '저장했습니다. 새로 쓰기 화면에 바로 반영됩니다.' : '기본 양식으로 되돌렸습니다.' })
  }

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">글 양식</h1>
        <div className="quick">
          {custom && <button type="button" className="btn ghost" onClick={() => send('DELETE')} disabled={busy}>기본값으로</button>}
          <button type="button" className="btn" onClick={() => send('PUT')} disabled={busy || !dirty}>
            {busy ? <><Loader2 className="spin" /> 저장 중</> : dirty ? '저장' : '저장됨'}
          </button>
        </div>
      </div>
      <p className="side-note tpl-intro">
        새로 쓰기에서 올릴 위치와 분류에 맞춰 본문에 채워지는 틀입니다. <code>##</code> 제목이 상세 페이지의 목차가 됩니다.
        {!custom && ' 지금은 기본 양식을 쓰고 있습니다.'}
      </p>
      {msg && <p className={msg.ok ? 'form-ok' : 'form-error'} role="status">{msg.text}</p>}

      <div className="tpl-grid">
        <nav className="tpl-list" aria-label="양식 목록">
          {(['project', 'post'] as const).map((target) => (
            <div key={target} className="side-box">
              <p className="side-title">{TARGET_LABEL[target]}</p>
              <ul>
                {items.filter((t) => t.target === target).map((t) => (
                  <li key={t.id}>
                    <button type="button" aria-current={t.id === openId ? 'true' : undefined} onClick={() => setOpenId(t.id)}>
                      {t.name}{t.category && <small> · {t.category}</small>}
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn ghost sm" onClick={() => add(target)}>+ {TARGET_LABEL[target]} 양식</button>
            </div>
          ))}
        </nav>

        {current ? (
          <div className="tpl-edit">
            <div className="tpl-fields">
              <label className="field">
                <span>이름</span>
                <input value={current.name} maxLength={40} onChange={(e) => update(current.id, { name: e.target.value })} />
              </label>
              <label className="field">
                <span>올릴 위치</span>
                <select value={current.target} onChange={(e) => update(current.id, { target: e.target.value as TemplateTarget, category: '' })}>
                  <option value="project">프로젝트</option>
                  <option value="post">공부 기록</option>
                </select>
              </label>
              {current.target === 'post' && (
                <label className="field">
                  <span>연결할 분류 <small>이 분류를 고르면 자동 선택</small></span>
                  <select value={current.category} onChange={(e) => update(current.id, { category: e.target.value })}>
                    <option value="">없음 (기본 양식)</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              )}
              <label className="field tpl-desc">
                <span>설명 <small>양식 고르는 목록에 함께 보임</small></span>
                <input value={current.description} maxLength={120} onChange={(e) => update(current.id, { description: e.target.value })} />
              </label>
            </div>

            <label className="field">
              <span>본문 틀 <small>마크다운</small></span>
              <textarea className="body-area" rows={22} value={current.body} onChange={(e) => update(current.id, { body: e.target.value })} />
            </label>

            <div className="tpl-foot">
              <p className="side-note">목차: {outline.length ? outline.join(' → ') : '## 제목이 없습니다'}</p>
              <div className="quick">
                <button type="button" className="btn ghost sm" onClick={() => move(current.id, -1)}>위로</button>
                <button type="button" className="btn ghost sm" onClick={() => move(current.id, 1)}>아래로</button>
                <button type="button" className="btn ghost sm danger" onClick={() => remove(current.id)}>빼기</button>
              </div>
            </div>
          </div>
        ) : (
          <p className="empty">양식을 골라 주세요.</p>
        )}
      </div>
    </>
  )
}

export default TemplateManager
