'use client'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <header className="page-header">
      <p className="eyebrow">500</p>
      <h1>문제가 생겼습니다</h1>
      <div className="actions">
        <button className="btn" onClick={reset}>다시 시도</button>
      </div>
    </header>
  )
}
