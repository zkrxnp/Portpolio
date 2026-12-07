'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { sectionsFrom } from '@/lib/markdown'
import { PROJECT_CATEGORIES, PROJECT_VISUALS, PROJECT_STATUSES, CATEGORY_MAX, CATEGORY_PATTERN, mergeCategories } from '@/lib/constants'
import { pickTemplate, TARGET_LABEL, type TemplateTarget, type WritingTemplate } from '@/lib/templates'
import Visual from '@/components/site/Visual'
import TagInput from './TagInput'
import Preview from './Preview'

/**
 * 프로젝트 추가와 글쓰기를 한 화면에서 합니다.
 * 위쪽 공통 칸(제목·요약·본문)은 같고, '올릴 위치'를 고르면 오른쪽 설정 칸이 그 위치에 맞게 바뀝니다.
 * 본문은 위치와 분류에 맞는 양식으로 채워지며, 손대지 않은 양식은 위치·분류를 바꿀 때 함께 바뀝니다.
 * 수정 모드에서는 이미 올린 위치를 바꾸지 않습니다(다른 컬렉션으로 옮기는 일이라 링크·조회수가 끊깁니다).
 */

export type ProjectOption = { _id: string; title: string; published?: boolean }
type View = 'write' | 'split' | 'preview'
const NEW_CAT = '__new__'

export type Common = { title: string; slug: string; summary: string; body: string; published: boolean }
export type ProjectFields = {
  category: string; status: string; visual: string; thumbnail: string; period: string; role: string
  stack: string[]; links: { repo: string; writeup: string; demo: string }; featured: boolean; order: number
}
export type PostFields = { category: string; tags: string[]; relatedProjectIds: string[] }

const EMPTY_COMMON: Common = { title: '', slug: '', summary: '', body: '', published: false }
const EMPTY_PROJECT: ProjectFields = {
  category: PROJECT_CATEGORIES[0], status: '진행 중', visual: 'none', thumbnail: '', period: '', role: '',
  stack: [], links: { repo: '', writeup: '', demo: '' }, featured: false, order: 0,
}
const EMPTY_POST: PostFields = { category: '기타', tags: [], relatedProjectIds: [] }

export function Composer({
  mode,
  id,
  to: initialTo,
  common: initialCommon,
  project: initialProject,
  post: initialPost,
  projects = [],
  templates,
  categories = [],
}: {
  mode: 'create' | 'edit'
  id?: string
  to: TemplateTarget
  common?: Common
  project?: ProjectFields
  post?: PostFields
  projects?: ProjectOption[]
  templates: WritingTemplate[]
  /** 공부 기록 분류 목록(기본 + 이미 쓰인 분류) */
  categories?: string[]
}) {
  const router = useRouter()
  const [to, setTo] = useState<TemplateTarget>(initialTo)
  const [proj, setProj] = useState<ProjectFields>(initialProject ?? EMPTY_PROJECT)
  const [post, setPost] = useState<PostFields>(initialPost ?? EMPTY_POST)

  // 새 글은 위치·분류에 맞는 양식으로 시작합니다. 수정은 저장된 본문 그대로.
  const first = mode === 'create' ? pickTemplate(templates, initialTo, initialTo === 'post' ? EMPTY_POST.category : '') : undefined
  const [common, setCommon] = useState<Common>(initialCommon ?? { ...EMPTY_COMMON, body: first?.body ?? '' })
  const [templateId, setTemplateId] = useState(first?.id ?? '')
  // 마지막으로 채운 양식 본문. 지금 본문이 이것과 같으면 '아직 손대지 않은 양식'으로 보고 자유롭게 바꿉니다.
  const applied = useRef(first?.body ?? '')

  // 작성만 / 나란히(작성 + 미리보기) / 미리보기만. 마지막으로 고른 방식을 기억합니다.
  const [view, setView] = useState<View>('split')
  useEffect(() => {
    const saved = localStorage.getItem('composer-view')
    if (saved === 'write' || saved === 'split' || saved === 'preview') setView(saved)
  }, [])
  const choose = (v: View) => { setView(v); localStorage.setItem('composer-view', v) }
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)

  /** 나란히 보기에서 본문 스크롤 위치를 미리보기에 비율로 맞춥니다. */
  function syncScroll() {
    const a = editorRef.current
    const b = previewRef.current
    if (!a || !b || view !== 'split') return
    const ratio = a.scrollTop / Math.max(1, a.scrollHeight - a.clientHeight)
    b.scrollTop = ratio * (b.scrollHeight - b.clientHeight)
  }
  // 공부 기록 분류: 목록에 없는 새 이름을 만들 수 있습니다. 저장 전까지는 이 화면에만 있습니다.
  const [cats, setCats] = useState(() => mergeCategories([...categories, initialPost?.category ?? '']))
  const [adding, setAdding] = useState(false)
  const [newCat, setNewCat] = useState('')
  const [catError, setCatError] = useState('')

  function addCategory() {
    const name = newCat.replace(/\s+/g, ' ').trim()
    if (!name) return setCatError('분류 이름을 입력하세요.')
    if (name === '전체') return setCatError("'전체'는 분류 이름으로 쓸 수 없습니다.")
    if (name.length > CATEGORY_MAX) return setCatError(`분류 이름은 ${CATEGORY_MAX}자까지입니다.`)
    if (!CATEGORY_PATTERN.test(name)) return setCatError('글자·숫자·공백과 . _ & + · - 만 쓸 수 있습니다.')
    const existing = cats.find((c) => c.toLowerCase() === name.toLowerCase())
    if (!existing) setCats((list) => mergeCategories([...list, name]))
    changePostCategory(existing ?? name)
    setAdding(false)
    setNewCat('')
    setCatError('')
  }

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const outline = useMemo(() => sectionsFrom(common.body), [common.body])
  const own = templates.filter((t) => t.target === to)

  const setC = <K extends keyof Common>(k: K, v: Common[K]) => setCommon((c) => ({ ...c, [k]: v }))
  const setP = <K extends keyof ProjectFields>(k: K, v: ProjectFields[K]) => setProj((p) => ({ ...p, [k]: v }))
  const setL = <K extends keyof PostFields>(k: K, v: PostFields[K]) => setPost((p) => ({ ...p, [k]: v }))

  const untouched = () => common.body.trim() === '' || common.body === applied.current

  /** 양식을 본문에 채웁니다. ask가 참이고 본문을 고쳤다면 먼저 묻습니다. */
  function apply(t: WritingTemplate | undefined, ask: boolean): boolean {
    if (!t) return false
    if (ask && !untouched() && !window.confirm(`본문을 '${t.name}' 양식으로 바꿀까요? 지금 쓴 본문은 사라집니다.`)) return false
    applied.current = t.body
    setTemplateId(t.id)
    setCommon((c) => ({ ...c, body: t.body }))
    return true
  }

  function changeTarget(next: TemplateTarget) {
    if (next === to) return
    setTo(next)
    // 새로고침해도 고른 위치가 유지되게 주소의 ?to=도 바꿉니다(기록은 남기지 않음).
    if (mode === 'create') window.history.replaceState(null, '', `/admin/write?to=${next}`)
    setErrors({})
    const t = pickTemplate(templates, next, next === 'post' ? post.category : '')
    if (untouched()) apply(t, false)
    else setTemplateId('')
  }

  function changeTemplate(nextId: string) {
    const t = templates.find((x) => x.id === nextId)
    if (!apply(t, true)) return
    if (t && to === 'post' && t.category) setL('category', t.category)
  }

  function changePostCategory(cat: string) {
    setL('category', cat)
    // 분류에 딸린 양식이 있고 본문을 아직 안 고쳤다면 양식도 따라 바꿉니다.
    const t = pickTemplate(templates, 'post', cat)
    if (mode === 'create' && t && t.id !== templateId && untouched()) apply(t, false)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setErrors({})

    const base = to === 'project' ? '/api/admin/projects' : '/api/admin/posts'
    const payload =
      to === 'project'
        ? { title: common.title, slug: common.slug, summary: common.summary, body: common.body, published: common.published, ...proj }
        : { title: common.title, slug: common.slug, excerpt: common.summary, body: common.body, published: common.published, ...post }

    const res = await fetch(mode === 'create' ? base : `${base}/${id}`, {
      method: mode === 'create' ? 'POST' : 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      if (Array.isArray(data.issues)) {
        setErrors(Object.fromEntries(data.issues.map((i: { path: string; message: string }) => [i.path === 'excerpt' ? 'summary' : i.path, i.message])))
      }
      setError(data.error ?? '저장하지 못했습니다.')
      setBusy(false)
      return
    }

    router.push(to === 'project' ? '/admin/projects' : '/admin/posts')
    router.refresh()
  }

  const words = common.body.trim().split(/\s+/).filter(Boolean).length
  const back = mode === 'edit' ? (to === 'project' ? '/admin/projects' : '/admin/posts') : '/admin'
  const heading = mode === 'create' ? '새로 쓰기' : `${TARGET_LABEL[to]} 수정`

  return (
    <form className="editor" onSubmit={save}>
      <div className="admin-head">
        <h1 className="admin-title">{heading}</h1>
        <div className="quick">
          <Link className="btn ghost" href={back}>취소</Link>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? <><Loader2 className="spin" /> 저장 중</> : common.published ? '저장하고 공개' : '비공개로 저장'}
          </button>
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className={`editor-grid${view === 'write' ? '' : ' is-wide'}`}>
        <div className="editor-main">
          <div className="side-box compose-top">
            <fieldset className="field target-pick" disabled={mode === 'edit'}>
              <legend>올릴 위치</legend>
              <div className="seg" role="radiogroup">
                {(['project', 'post'] as const).map((t) => (
                  <label key={t} className="seg-opt">
                    <input type="radio" name="target" value={t} checked={to === t} onChange={() => changeTarget(t)} />
                    <span>{TARGET_LABEL[t]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field target-pick">
              <legend>공개 여부</legend>
              <div className="seg" role="radiogroup">
                {([[true, '공개'], [false, '비공개']] as const).map(([v, label]) => (
                  <label key={label} className={`seg-opt${v ? ' is-public' : ''}`}>
                    <input type="radio" name="visibility" checked={common.published === v} onChange={() => setC('published', v)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field target-pick tpl-pick">
              <legend>글 양식 <small><Link href="/admin/templates" target="_blank">양식 고치기 ↗</Link></small></legend>
              <div className="chips" role="radiogroup" aria-label="글 양식">
                {own.map((t) => (
                  <label key={t.id} className="chip" title={t.description || undefined}>
                    <input type="radio" name="template" value={t.id} checked={templateId === t.id} onChange={() => changeTemplate(t.id)} />
                    <span>{t.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <label className="field title-field">
            <span>제목</span>
            <input value={common.title} onChange={(e) => setC('title', e.target.value)} required maxLength={to === 'project' ? 80 : 140} />
            {errors.title && <em className="field-error">{errors.title}</em>}
          </label>

          <label className="field">
            <span>요약</span>
            <textarea value={common.summary} onChange={(e) => setC('summary', e.target.value)} rows={2}
              required={to === 'project'} maxLength={to === 'project' ? 300 : 400} />
            {errors.summary && <em className="field-error">{errors.summary}</em>}
          </label>

          <div className="tabs view-tabs" role="tablist" aria-label="보기 방식">
            {([['write', '작성'], ['split', '나란히'], ['preview', '미리보기']] as const).map(([v, label]) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} className={`vt-${v}`} onClick={() => choose(v)}>{label}</button>
            ))}
            <span className="tabs-note num">{Math.max(1, Math.round(words / 300))}분 분량 · {words.toLocaleString('ko-KR')}단어</span>
          </div>

          <div className={`compose-body is-${view}`}>
            {view !== 'preview' && (
              <textarea ref={editorRef} className="body-area" value={common.body} onChange={(e) => setC('body', e.target.value)}
                onScroll={syncScroll} aria-label="본문 (마크다운)" spellCheck={false} />
            )}
            {view !== 'write' && (
              <Preview to={to} common={common} proj={proj} post={post} projects={projects} scrollRef={previewRef} />
            )}
          </div>
        </div>

        <aside className="editor-side">
          <div className="side-box">
            <p className="side-title">주소</p>
            <label className="field">
              <span>슬러그</span>
              <input className="num" value={common.slug} onChange={(e) => setC('slug', e.target.value)} placeholder={to === 'project' ? 'blue-team-lab' : 'ctf-writeup'} />
            </label>
          </div>

          {view === 'write' && outline.length > 0 && (
            <div className="side-box">
              <p className="side-title">목차</p>
              <ol className="outline">{outline.map((s, i) => <li key={`${s}-${i}`}>{s}</li>)}</ol>
            </div>
          )}

          <div className="side-box">
            <p className="side-title">{TARGET_LABEL[to]} 설정</p>
            {to === 'project' ? (
              <>
                <label className="field">
                  <span>진행 상태</span>
                  <select value={proj.status} onChange={(e) => setP('status', e.target.value)}>
                    {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>분야</span>
                  <select value={proj.category} onChange={(e) => setP('category', e.target.value)}>
                    {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>기간</span>
                  <input value={proj.period} onChange={(e) => setP('period', e.target.value)} placeholder="2025.03 – 2025.06" maxLength={40} />
                </label>
                <label className="field">
                  <span>담당 역할</span>
                  <input value={proj.role} onChange={(e) => setP('role', e.target.value)} placeholder="탐지 룰 설계, 오탐 튜닝" maxLength={120} />
                </label>
                <label className="field">
                  <span>사용 기술</span>
                  <TagInput value={proj.stack} onChange={(v) => setP('stack', v)} placeholder="Python, Docker" />
                </label>
              </>
            ) : (
              <>
                <label className="field">
                  <span>분류</span>
                  <select value={post.category} onChange={(e) => (e.target.value === NEW_CAT ? setAdding(true) : changePostCategory(e.target.value))}>
                    {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                    <option value={NEW_CAT}>+ 새 분류 추가…</option>
                  </select>
                </label>
                {adding && (
                  <div className="field new-cat">
                    <span>새 분류 이름</span>
                    <div className="new-cat-row">
                      <input
                        autoFocus
                        value={newCat}
                        maxLength={CATEGORY_MAX}
                        placeholder="예: 포렌식"
                        onChange={(e) => { setNewCat(e.target.value); setCatError('') }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); addCategory() }
                          if (e.key === 'Escape') { e.preventDefault(); setAdding(false) }
                        }}
                      />
                      <button type="button" className="btn sm" onClick={addCategory}>추가</button>
                      <button type="button" className="btn ghost sm" onClick={() => { setAdding(false); setNewCat(''); setCatError('') }}>취소</button>
                    </div>
                    {(catError || errors.category) && <em className="field-error">{catError || errors.category}</em>}
                  </div>
                )}
                <label className="field">
                  <span>태그</span>
                  <TagInput value={post.tags} onChange={(v) => setL('tags', v)} placeholder="리버싱, 포렌식" />
                </label>
              </>
            )}
          </div>

          {to === 'project' ? (
            <>
              <div className="side-box">
                <p className="side-title">링크</p>
                {(['repo', 'writeup', 'demo'] as const).map((k) => (
                  <label className="field" key={k}>
                    <span>{k === 'repo' ? 'GitHub' : k === 'writeup' ? '라이트업' : '데모'}</span>
                    <input className="num" value={proj.links[k]} onChange={(e) => setP('links', { ...proj.links, [k]: e.target.value })} placeholder="https://..." />
                    {errors[`links.${k}`] && <em className="field-error">{errors[`links.${k}`]}</em>}
                  </label>
                ))}
              </div>
              <div className="side-box">
                <p className="side-title">썸네일</p>
                <label className="field">
                  <span>그래픽</span>
                  <select value={proj.visual} onChange={(e) => setP('visual', e.target.value)}>
                    {PROJECT_VISUALS.map((v) => (
                      <option key={v} value={v}>{v === 'log' ? '탐지 로그' : v === 'trust' ? '신뢰 경계' : v === 'hex' ? '헥스 덤프' : '없음'}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>대표 이미지</span>
                  <input className="num" value={proj.thumbnail} onChange={(e) => setP('thumbnail', e.target.value)} maxLength={300} />
                  {errors.thumbnail && <em className="field-error">{errors.thumbnail}</em>}
                </label>
                {proj.visual !== 'none' && <div className="visual-preview"><Visual kind={proj.visual} /></div>}
              </div>
            </>
          ) : (
            projects.length > 0 && (
              <div className="side-box" role="group" aria-labelledby="related-title">
                <p className="side-title" id="related-title">관련 프로젝트</p>
                {projects.map((p) => (
                  <label className="check" key={p._id}>
                    <input
                      type="checkbox"
                      checked={post.relatedProjectIds.includes(p._id)}
                      onChange={(e) => setL('relatedProjectIds', e.target.checked
                        ? [...post.relatedProjectIds, p._id]
                        : post.relatedProjectIds.filter((x) => x !== p._id))}
                    />
                    <span>{p.title}{!p.published && <small className="side-note"> · 비공개</small>}</span>
                  </label>
                ))}
              </div>
            )
          )}

          {to === 'project' && (
            <div className="side-box">
              <p className="side-title">목록 표시</p>
                <label className="check">
                  <input type="checkbox" checked={proj.featured} onChange={(e) => setP('featured', e.target.checked)} />
                  <span>목록 맨 위에 고정</span>
                </label>
                <label className="field">
                  <span>정렬 순서</span>
                  <input className="num" type="number" min={0} max={999} value={proj.order} onChange={(e) => setP('order', Number(e.target.value) || 0)} />
                </label>
            </div>
          )}
        </aside>
      </div>
    </form>
  )
}

export default Composer
