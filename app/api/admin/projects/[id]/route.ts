import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { isValidObjectId } from 'mongoose'
import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import { projectInput } from '@/lib/validation'
import { ok, fail, handleError, slugify } from '@/lib/http'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (!isValidObjectId(id)) return fail('잘못된 식별자입니다.', 400)
    await dbConnect()
    const item = await Project.findById(id).lean()
    if (!item) return fail('프로젝트를 찾을 수 없습니다.', 404)
    return ok({ item })
  } catch (err) {
    return handleError(err)
  }
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (!isValidObjectId(id)) return fail('잘못된 식별자입니다.', 400)
    const { slug: rawSlug, ...data } = projectInput.parse(await req.json())
    // 기호뿐인 제목이면 빈 슬러그가 됩니다. 그때는 slug를 갱신 대상에서 빼서 기존 공개 URL을 유지합니다.
    const slug = slugify(rawSlug || data.title)
    await dbConnect()
    const item = await Project.findByIdAndUpdate(
      id,
      slug ? { ...data, slug } : data,
      { new: true, runValidators: true },
    ).lean()
    if (!item) return fail('프로젝트를 찾을 수 없습니다.', 404)
    return ok({ item })
  } catch (err) {
    return handleError(err)
  }
}

/** PATCH — 공개 여부만 바꿉니다(목록의 공개/비공개 버튼). 다른 필드는 받지 않습니다. */
const patchInput = z.object({ published: z.boolean() }).strict()

export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (!isValidObjectId(id)) return fail('잘못된 식별자입니다.', 400)
    const { published } = patchInput.parse(await req.json())
    await dbConnect()
    const item = await Project.findByIdAndUpdate(id, { $set: { published } }, { new: true, projection: { published: 1 } }).lean()
    if (!item) return fail('프로젝트를 찾을 수 없습니다.', 404)
    return ok({ item: { _id: String(item._id), published: item.published } })
  } catch (err) {
    return handleError(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (!isValidObjectId(id)) return fail('잘못된 식별자입니다.', 400)
    await dbConnect()
    const res = await Project.findByIdAndDelete(id)
    if (!res) return fail('프로젝트를 찾을 수 없습니다.', 404)
    return ok({ ok: true })
  } catch (err) {
    return handleError(err)
  }
}
