import { type NextRequest } from 'next/server'
import { revalidatePath } from 'next/cache'
import SiteContent, { CONTENT_DEFAULTS, CONTENT_KEYS, fieldOf, loadContent, type ContentKey } from '@/lib/models/SiteContent'
import { activitiesInput, skillsInput, aboutInput } from '@/lib/validation'
import { ok, fail, handleError } from '@/lib/http'
import dbConnect from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ key: string }> }

/** 요청 본문 → 저장할 값. 목록은 { items: [...] }, 소개 글은 객체 그대로 받습니다. */
const PARSE = {
  activities: (body: unknown) => activitiesInput.parse(body).items,
  skills: (body: unknown) => skillsInput.parse(body).items,
  about: (body: unknown) => aboutInput.parse(body),
} as const

async function keyOf(ctx: Ctx): Promise<ContentKey | null> {
  const { key } = await ctx.params
  return (CONTENT_KEYS as readonly string[]).includes(key) ? (key as ContentKey) : null
}

/** 이 목록을 그리는 공개 페이지 */
function refresh(key: ContentKey) {
  // 소개 글의 관심 분야는 모든 공개 페이지의 사이드바에 나오므로 레이아웃째 새로 그립니다.
  if (key === 'about') return revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath(key === 'skills' ? '/skills' : '/activities')
  if (key === 'activities') revalidatePath('/about')
}

/** 관리자 전용(미들웨어가 /api/admin/* 를 로그인·같은 출처로 막음) */
export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const key = await keyOf(ctx)
    if (!key) return fail('없는 목록입니다.', 404)
    return ok(await loadContent(key))
  } catch (err) {
    return handleError(err)
  }
}

/** 목록 전체를 덮어씁니다. */
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const key = await keyOf(ctx)
    if (!key) return fail('없는 목록입니다.', 404)
    const data = PARSE[key](await req.json())
    await dbConnect()
    await SiteContent.updateOne({ key }, { $set: { [fieldOf(key)]: data } }, { upsert: true })
    refresh(key)
    return ok({ data, custom: true })
  } catch (err) {
    return handleError(err)
  }
}

/** 기본값으로 되돌립니다(저장된 문서 삭제). */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const key = await keyOf(ctx)
    if (!key) return fail('없는 목록입니다.', 404)
    await dbConnect()
    await SiteContent.deleteOne({ key })
    refresh(key)
    return ok({ data: CONTENT_DEFAULTS[key], custom: false })
  } catch (err) {
    return handleError(err)
  }
}
