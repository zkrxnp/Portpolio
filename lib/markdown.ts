import { marked } from 'marked'
import DOMPurify from 'isomorphic-dompurify'

marked.setOptions({ gfm: true, breaks: true })

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** [[대상]]의 대상을 슬러그 모양으로. 실제 문서는 /go/<slug>가 서버에서 찾아갑니다. */
export function wikiSlug(target: string): string {
  return target.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9가-힣\-]/g, '').slice(0, 140)
}

/**
 * 옵시디언 위키링크: [[slug]] 또는 [[slug|보일 이름]].
 * 파서 확장으로 넣어서 코드 블록·인라인 코드 안의 [[...]]는 건드리지 않습니다.
 */
marked.use({
  extensions: [
    {
      name: 'wikilink',
      level: 'inline',
      start(src: string) {
        const i = src.indexOf('[[')
        return i < 0 ? undefined : i
      },
      tokenizer(src: string) {
        const m = /^\[\[([^\]|\n]{1,120})(?:\|([^\]\n]{1,120}))?\]\]/.exec(src)
        if (!m) return undefined
        return { type: 'wikilink', raw: m[0], target: m[1], label: (m[2] ?? m[1]).trim() }
      },
      renderer(token) {
        const slug = wikiSlug(String(token.target))
        if (!slug) return escapeHtml(String(token.raw))
        return `<a class="internal-link" href="/go/${encodeURIComponent(slug)}">${escapeHtml(String(token.label))}</a>`
      },
    },
  ],
})

const CALLOUTS = new Set(['note', 'info', 'tip', 'success', 'question', 'warning', 'danger', 'bug', 'example', 'quote', 'abstract', 'failure'])

/**
 * 옵시디언 콜아웃: 인용문 첫 줄이 [!종류] 제목 이면 색 있는 상자로 바꿉니다.
 *   > [!warning] 주의
 *   > 본문
 * 제목은 marked가 이미 이스케이프한 텍스트이고, 결과는 그대로 DOMPurify를 한 번 더 거칩니다.
 */
function callouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!([a-zA-Z]{1,20})\][+-]?[ \t]*([^<\n]*)(?:<br>\s*)?/g,
    (_m, type: string, title: string) => {
      const t = type.toLowerCase()
      const kind = CALLOUTS.has(t) ? t : 'note'
      return `<blockquote class="callout callout-${kind}"><p class="callout-title">${title.trim() || kind.toUpperCase()}</p><p>`
    },
  )
}

/**
 * 본문은 관리자만 쓰지만, 계정이 털리면 그대로 저장형 XSS가 되므로
 * 렌더 직전에 한 번 더 걸러냅니다.
 */
let hookInstalled = false

function installHook() {
  if (hookInstalled) return
  hookInstalled = true
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    // 바깥 사이트 링크는 새 탭으로 열고, 열린 창이 opener를 건드리지 못하게 rel을 붙입니다.
    // 사이트 안 링크(/…, #…)는 같은 탭 그대로이고, 본문이 직접 넣은 target은 남기지 않습니다.
    if (node.tagName === 'A') {
      if (/^https?:/i.test(node.getAttribute('href') ?? '')) {
        node.setAttribute('target', '_blank')
        node.setAttribute('rel', 'noopener noreferrer')
      } else {
        node.removeAttribute('target')
      }
    }
    // 허용되지 않은 주소라 src가 지워진 이미지는 빈 <img>로 남지 않게 통째로 뺍니다.
    if (node.tagName === 'IMG' && !node.getAttribute('src')) node.parentNode?.removeChild(node)
  })
}

export function renderMarkdown(src: string): string {
  installHook()
  const raw = callouts(marked.parse(src ?? '', { async: false }) as string)
  return DOMPurify.sanitize(raw, {
    ALLOWED_TAGS: [
      'p','br','hr','h1','h2','h3','h4','h5','h6','strong','em','del','code','pre',
      'blockquote','ul','ol','li','a','img','table','thead','tbody','tr','th','td','span',
    ],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'class', 'target', 'rel'],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|#|\/)/i,
  })
}

/** 본문의 ## 제목 목록(코드 블록 안은 제외). 상세 페이지 목차에 씁니다. */
export function sectionsFrom(src: string): string[] {
  return marked
    .lexer(src ?? '')
    .filter((t) => t.type === 'heading' && (t as { depth: number }).depth === 2)
    .map((t) => (t as { text: string }).text.replace(/[*_`]/g, '').trim())
}

/**
 * 렌더된 HTML의 h2에 순서대로 id="sec-1"… 를 붙입니다. sanitize가 끝난 뒤 우리가 만든
 * 숫자 id만 넣으므로, 본문에 id 속성을 허용하지 않아도 됩니다.
 */
export function withSectionIds(html: string): string {
  let n = 0
  return html.replace(/<h2>/g, () => `<h2 id="sec-${++n}">`)
}

/**
 * "왜 시작했나" 같은 첫 동기 섹션의 첫 문단을 "해결하려던 문제"로 씁니다.
 * 그런 섹션이 없으면 빈 문자열을 돌려주고, 화면은 그 줄을 그리지 않습니다.
 */
export function problemFrom(src: string, max = 140): string {
  const tokens = marked.lexer(src ?? '')
  const i = tokens.findIndex((t) => t.type === 'heading' && /왜|문제|배경|동기|목적/.test((t as { text: string }).text))
  if (i < 0) return ''
  const para = tokens.slice(i + 1).find((t) => t.type === 'paragraph' || t.type === 'heading')
  if (!para || para.type !== 'paragraph') return ''
  // excerptFrom은 '-'·'_'까지 지워 "CVE-2023-22809"·"N-day"가 깨지므로, 강조·링크 기호만 걷어 냅니다.
  const text = (para as { text: string }).text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, a: string, b?: string) => b ?? a)
    .replace(/\*\*|__|`|~~/g, '')
    .replace(/(^|\s)\*(\S[^*]*\S|\S)\*(?=\s|$|[.,])/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text
}

/**
 * 요약을 비워 두고 저장할 때 쓰는 자동 요약: 본문에서 실제 문장만 모아 앞부분 max자.
 * - 제목(#), 코드 블록, 이미지, 표, 구분선은 건너뜀
 * - 목록·인용 기호는 줄 앞에서만 지움(본문 속 "CVE-2023-22809", "sudo_edit"는 그대로)
 * - "- 기간:"처럼 콜론으로 끝나는 빈 항목(양식의 빈칸)은 건너뜀
 * 양식만 있고 아직 쓴 문장이 없으면 빈 문자열입니다.
 */
export function excerptFrom(markdownBody: string, max = 180): string {
  const lines = (markdownBody ?? '')
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '\n')
    .split('\n')
  const parts: string[] = []
  for (const raw of lines) {
    let line = raw.trim()
    if (!line || /^#{1,6}\s/.test(line) || line.startsWith('|') || /^([-*_])\1{2,}$/.test(line)) continue
    line = line
      .replace(/^(>\s*)+/, '')
      .replace(/^([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/(\*\*|__|~~|`)/g, '')
      .replace(/(^|\s)[*_](\S)/g, '$1$2')
      .replace(/(\S)[*_](?=\s|$|[.,!?])/g, '$1')
      .trim()
    if (!line || /[:：]$/.test(line)) continue
    parts.push(line)
    if (parts.join(' ').length > max) break
  }
  const text = parts.join(' ').replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text
}
