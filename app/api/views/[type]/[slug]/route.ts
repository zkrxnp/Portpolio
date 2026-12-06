import { type NextRequest } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Project from '@/lib/models/Project'
import Post from '@/lib/models/Post'
import { ViewHit, ViewDaily } from '@/lib/models/View'
import { takeHit } from '@/lib/models/RateHit'
import { clientIp, hashIp } from '@/lib/rateLimit'
import { getSession } from '@/lib/auth'
import { isBot, isSameSite, kstDay, nextKstMidnight } from '@/lib/views'
import { ok, fail, handleError, decodeSlug } from '@/lib/http'

export const dynamic = 'force-dynamic'

/** 한 IP가 한 시간에 올릴 수 있는 조회 수 상한. 글을 여러 개 둘러보는 사람은 넉넉히, 도배는 막을 만큼. */
const PER_IP_HOURLY = 60

/**
 * 조회 1회 기록. 서버 렌더 중에 올리지 않고 브라우저가 페이지를 연 뒤 한 번 호출합니다
 * (프리페치·크롤러가 숫자를 부풀리지 않도록). 세는 조건은 lib/views.ts 맨 위 주석 참고.
 * 세지 않은 경우에도 200과 현재 숫자를 돌려줘 화면은 항상 최신 값을 보여줍니다.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ type: string; slug: string }> },
) {
  try {
    const { type, slug: raw } = await params
    if (type !== 'project' && type !== 'post') return fail('알 수 없는 대상입니다.', 400)
    const slug = decodeSlug(raw)

    await dbConnect()
    const query = { slug, published: true }
    const current = async () =>
      type === 'project'
        ? Project.findOne(query).select('views').lean<{ views: number } | null>()
        : Post.findOne(query).select('views').lean<{ views: number } | null>()

    const doc = await current()
    if (!doc) return fail('대상을 찾을 수 없습니다.', 404)
    const skip = (reason: string) => ok({ views: doc.views ?? 0, counted: false, reason })

    if (isBot(req.headers.get('user-agent'))) return skip('bot')
    if (!isSameSite(req.headers, req.nextUrl.origin)) return skip('cross-site')
    if (await getSession()) return skip('admin')

    const visitor = hashIp(clientIp(req.headers))
    const day = kstDay()
    try {
      await ViewHit.create({ key: `${type}:${slug}:${visitor}:${day}`, expireAt: nextKstMidnight() })
    } catch (err) {
      if ((err as { code?: number })?.code === 11000) return skip('seen-today')
      throw err
    }
    const cap = await takeHit(`view:${visitor}`, 3600_000, PER_IP_HOURLY)
    if (!cap.ok) return skip('rate-limited')

    const update = { $inc: { views: 1 } }
    const opts = { new: true, projection: { views: 1 } }
    const [updated] = await Promise.all([
      type === 'project'
        ? Project.findOneAndUpdate(query, update, opts).lean<{ views: number } | null>()
        : Post.findOneAndUpdate(query, update, opts).lean<{ views: number } | null>(),
      ViewDaily.updateOne({ day, type, slug }, { $inc: { count: 1 } }, { upsert: true }),
    ])
    return ok({ views: updated?.views ?? (doc.views ?? 0) + 1, counted: true })
  } catch (err) {
    return handleError(err)
  }
}
