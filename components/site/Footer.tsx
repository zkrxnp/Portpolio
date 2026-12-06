import Link from 'next/link'

export function Footer() {
  return (
    <footer className="site-footer">
      <span>© {new Date().getFullYear()} 정현진</span>
      <Link href="/admin">관리</Link>
    </footer>
  )
}

export default Footer
