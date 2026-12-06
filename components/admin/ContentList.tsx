'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Loader2, ArrowUp, ArrowDown, Trash2 } from 'lucide-react'

type Row<T> = { key: number; value: T }

/**
 * 활동·기술 목록 편집의 공통 부분: 화면에서 고친 뒤 한 번에 저장(PUT), 기본값으로(DELETE).
 * 저장 전에는 서버에 아무것도 바뀌지 않으므로, 실수하면 새로고침으로 되돌릴 수 있습니다.
 * 항목마다 화면용 key를 따로 둬서, 순서를 바꾸거나 지워도 입력칸이 다른 항목과 섞이지 않습니다.
 */
export function useContentList<T>(endpoint: string, initial: T[], initialCustom: boolean) {
  const seq = useRef(0)
  const wrap = (list: T[]): Row<T>[] => list.map((value) => ({ key: ++seq.current, value }))
  const [rows, setRows] = useState(() => wrap(initial))
  const [custom, setCustom] = useState(initialCustom)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  function change(next: (list: Row<T>[]) => Row<T>[]) {
    setRows(next)
    setDirty(true)
    setMsg(null)
  }

  const api = {
    update: (i: number, patch: Partial<T>) =>
      change((list) => list.map((r, j) => (j === i ? { ...r, value: { ...r.value, ...patch } } : r))),
    insert: (i: number, item: T) => change((list) => [...list.slice(0, i), { key: ++seq.current, value: item }, ...list.slice(i)]),
    remove: (i: number) => change((list) => list.filter((_, j) => j !== i)),
    move: (i: number, dir: -1 | 1) =>
      change((list) => {
        const j = i + dir
        if (j < 0 || j >= list.length) return list
        const next = [...list]
        ;[next[i], next[j]] = [next[j], next[i]]
        return next
      }),
  }

  async function send(method: 'PUT' | 'DELETE') {
    if (method === 'DELETE' && !window.confirm('저장한 목록을 지우고 처음 기본 목록으로 되돌릴까요?')) return
    setBusy(true)
    setMsg(null)
    const res = await fetch(endpoint, {
      method,
      headers: { 'content-type': 'application/json' },
      body: method === 'PUT' ? JSON.stringify({ items: rows.map((r) => r.value) }) : undefined,
    }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(false)
    if (!res?.ok) {
      const first = Array.isArray(data.issues) ? data.issues[0] : null
      // path는 "items.3.href"처럼 옵니다.
      const n = /^items\.(\d+)/.exec(String(first?.path ?? ''))?.[1]
      const where = n ? `${Number(n) + 1}번째 항목: ` : ''
      setMsg({ ok: false, text: first?.message ? where + first.message : data.error || '저장하지 못했습니다.' })
      return
    }
    setRows(wrap(data.data))
    setCustom(Boolean(data.custom))
    setDirty(false)
    setMsg({ ok: true, text: method === 'PUT' ? '저장했습니다. 사이트에 바로 반영됩니다.' : '기본 목록으로 되돌렸습니다.' })
  }

  return { rows, custom, dirty, busy, msg, send, ...api }
}

type ListState = { custom: boolean; dirty: boolean; busy: boolean; msg: { ok: boolean; text: string } | null; send: (m: 'PUT' | 'DELETE') => void }

/** 제목 줄: 기본값으로 · 저장 버튼과 결과 메시지 */
export function ListHead({ title, intro, state }: { title: string; intro: ReactNode; state: ListState }) {
  const { custom, dirty, busy, msg, send } = state
  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">{title}</h1>
        <div className="quick">
          {custom && <button type="button" className="btn ghost" onClick={() => send('DELETE')} disabled={busy}>기본값으로</button>}
          <button type="button" className="btn" onClick={() => send('PUT')} disabled={busy || !dirty}>
            {busy ? <><Loader2 className="spin" /> 저장 중</> : dirty ? '저장' : '저장됨'}
          </button>
        </div>
      </div>
      <p className="side-note tpl-intro">{intro}</p>
      {msg && <p className={msg.ok ? 'form-ok' : 'form-error'} role="status">{msg.text}</p>}
    </>
  )
}

/** 항목 오른쪽의 위로 · 아래로 · 빼기 */
export function RowTools({ index, total, label, move, remove }: {
  index: number; total: number; label: string; move: (i: number, d: -1 | 1) => void; remove: (i: number) => void
}) {
  return (
    <div className="row-tools">
      <button type="button" className="icon-btn" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`${label} 위로`}><ArrowUp /></button>
      <button type="button" className="icon-btn" onClick={() => move(index, 1)} disabled={index === total - 1} aria-label={`${label} 아래로`}><ArrowDown /></button>
      {/* 저장 전까지는 화면에서만 빠지고 새로고침으로 되돌릴 수 있어 따로 묻지 않습니다. */}
      <button type="button" className="icon-btn danger" onClick={() => remove(index)} aria-label={`${label} 빼기`}><Trash2 /></button>
    </div>
  )
}
