import Link from 'next/link'

export default function NotFound() {
  return (
    <header className="page-header">
      <p className="eyebrow">404</p>
      <h1>페이지를 찾을 수 없습니다</h1>
      <div className="actions">
        <Link className="btn" href="/">Home</Link>
        <Link className="btn ghost" href="/projects">Projects</Link>
      </div>
    </header>
  )
}
