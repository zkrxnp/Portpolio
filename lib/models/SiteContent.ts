import { Schema, model, models, type Model } from 'mongoose'
import { activities as DEFAULT_ACTIVITIES, type Activity } from '../activities'
import { skillGroups as DEFAULT_SKILLS, DEFAULT_ABOUT, type SkillGroup, type AboutContent } from '../profile'
import dbConnect from '../mongodb'

/**
 * 관리자 화면에서 고치는 사이트 본문(활동, 기술, 소개 글).
 * 종류마다 문서 하나(key)에 통째로 둡니다. 순서까지 한 번에 저장하므로
 * 한 문서를 덮어쓰는 쪽이 중간에 실패해도 반쯤 저장된 상태가 남지 않습니다.
 * - 목록(activities, skills)은 items 배열에, 소개 글(about)은 value 객체에 둡니다.
 * 저장된 문서가 없으면 코드에 있는 기본값을 씁니다(처음엔 DB에 아무것도 쓰지 않음).
 * 모양은 저장 전에 zod(activitiesInput, skillsInput, aboutInput)로 검사합니다.
 */
export const CONTENT_KEYS = ['activities', 'skills', 'about'] as const
export type ContentKey = (typeof CONTENT_KEYS)[number]
export type ContentData = { activities: Activity[]; skills: SkillGroup[]; about: AboutContent }

const SiteContentSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, enum: CONTENT_KEYS },
    items: { type: [Schema.Types.Mixed], default: undefined },
    value: { type: Schema.Types.Mixed, default: undefined },
  },
  { collection: 'site_content', timestamps: true, versionKey: false },
)

type SiteContentDoc = { key: ContentKey; items?: unknown[]; value?: unknown; updatedAt?: Date }

export const SiteContent: Model<SiteContentDoc> =
  (models.SiteContent as Model<SiteContentDoc>) || model<SiteContentDoc>('SiteContent', SiteContentSchema)

export const CONTENT_DEFAULTS: ContentData = { activities: DEFAULT_ACTIVITIES, skills: DEFAULT_SKILLS, about: DEFAULT_ABOUT }

/** 문서에 저장할 필드 이름 */
export const fieldOf = (key: ContentKey) => (key === 'about' ? 'value' : 'items')

/** 저장된 값이 있으면 그것을, 없으면 기본값을. custom은 기본값이 아닌지 여부. */
export async function loadContent<K extends ContentKey>(key: K): Promise<{ data: ContentData[K]; custom: boolean }> {
  await dbConnect()
  const doc = await SiteContent.findOne({ key }).lean()
  const saved = doc?.[fieldOf(key)]
  if (saved) return { data: saved as ContentData[K], custom: true }
  return { data: CONTENT_DEFAULTS[key], custom: false }
}

/** 공개 페이지용: DB에 닿지 못해도 기본값으로 그립니다. */
export async function getContent<K extends ContentKey>(key: K): Promise<ContentData[K]> {
  try {
    return (await loadContent(key)).data
  } catch {
    return CONTENT_DEFAULTS[key]
  }
}

export default SiteContent
