'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 페이지를 연 뒤 한 번 서버에 알립니다. 같은 방문자의 중복·봇·관리자 조회는
 * 서버가 걸러 내고(세지 않아도 현재 숫자는 돌려줌), 여기서는 화면 숫자만 갱신합니다.
 * ref는 개발 모드 StrictMode가 이펙트를 두 번 돌릴 때 요청이 두 번 가지 않게 합니다.
 */
export function ViewCounter({
  type,
  slug,
  initial,
}: {
  type: 'project' | 'post'
  slug: string
  initial: number
}) {
  const [views, setViews] = useState(initial)
  const sent = useRef('')

  useEffect(() => {
    const key = `${type}:${slug}`
    if (sent.current === key) return
    sent.current = key

    fetch(`/api/views/${type}/${encodeURIComponent(slug)}`, { method: 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (typeof d?.views === 'number') setViews(d.views) })
      .catch(() => { /* 조회수는 실패해도 페이지에 영향 없음 */ })
  }, [type, slug])

  return <span className="num">{views.toLocaleString('ko-KR')}회</span>
}

export default ViewCounter
