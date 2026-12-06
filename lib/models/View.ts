import { Schema, model, models, type Model } from 'mongoose'

/**
 * 조회 기록 두 가지.
 *
 * ViewHit: "이 방문자가 이 글을 오늘 이미 봤는가"를 판정하는 표식. key가 유일 인덱스라
 *   같은 key로 두 번째 insert는 중복 오류(11000)가 나고, 그때는 숫자를 올리지 않습니다.
 *   방문자는 sha256(IP + AUTH_SECRET)로만 남고 TTL 인덱스가 하루 뒤 지웁니다.
 *
 * ViewDaily: 날짜(KST) × 글 단위 집계. 관리자 개요의 일별 그래프에 씁니다.
 *   개인을 식별할 정보는 없고 숫자만 있습니다.
 */
const ViewHitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    expireAt: { type: Date, required: true },
  },
  { collection: 'viewhits', versionKey: false },
)
ViewHitSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 })

type ViewHitDoc = { key: string; expireAt: Date }

export const ViewHit: Model<ViewHitDoc> =
  (models.ViewHit as Model<ViewHitDoc>) || model<ViewHitDoc>('ViewHit', ViewHitSchema)

const ViewDailySchema = new Schema(
  {
    day: { type: String, required: true }, // YYYY-MM-DD (한국 시간)
    type: { type: String, required: true, enum: ['project', 'post'] },
    slug: { type: String, required: true },
    count: { type: Number, default: 0, min: 0 },
  },
  { collection: 'viewdaily', versionKey: false },
)
ViewDailySchema.index({ day: 1, type: 1, slug: 1 }, { unique: true })

export type ViewDailyDoc = { day: string; type: 'project' | 'post'; slug: string; count: number }

export const ViewDaily: Model<ViewDailyDoc> =
  (models.ViewDaily as Model<ViewDailyDoc>) || model<ViewDailyDoc>('ViewDaily', ViewDailySchema)
