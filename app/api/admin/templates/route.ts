import { type NextRequest } from 'next/server'
import dbConnect from '@/lib/mongodb'
import TemplateSet, { loadTemplates } from '@/lib/models/TemplateSet'
import { templatesInput } from '@/lib/validation'
import { ok, handleError } from '@/lib/http'
import { DEFAULT_TEMPLATES } from '@/lib/templates'

export const dynamic = 'force-dynamic'

/** 관리자 전용(로그인 없이 열림. 미들웨어가 쓰기 요청을 같은 출처로만 받음) */
export async function GET() {
  try {
    await dbConnect()
    return ok(await loadTemplates())
  } catch (err) {
    return handleError(err)
  }
}

/** 목록 전체를 덮어씁니다. */
export async function PUT(req: NextRequest) {
  try {
    const { items } = templatesInput.parse(await req.json())
    await dbConnect()
    await TemplateSet.updateOne({ key: 'writing' }, { $set: { items } }, { upsert: true })
    return ok({ items, custom: true })
  } catch (err) {
    return handleError(err)
  }
}

/** 기본 양식으로 되돌립니다(저장된 목록 삭제). */
export async function DELETE() {
  try {
    await dbConnect()
    await TemplateSet.deleteOne({ key: 'writing' })
    return ok({ items: DEFAULT_TEMPLATES, custom: false })
  } catch (err) {
    return handleError(err)
  }
}
