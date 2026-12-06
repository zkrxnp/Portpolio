import { Schema, model, models, type Model } from 'mongoose'
import { DEFAULT_TEMPLATES, type WritingTemplate } from '../templates'

/**
 * 글 양식 목록. 문서 하나(key: 'writing')에 배열로 통째로 둡니다.
 * 양식은 순서까지 한 번에 고치고 저장하므로, 여러 문서를 지우고 다시 넣는 것보다
 * 한 문서를 덮어쓰는 쪽이 중간에 실패해도 반쯤 저장된 상태가 남지 않습니다.
 */
const TemplateSetSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    items: {
      type: [
        {
          _id: false,
          id: String,
          name: String,
          target: { type: String, enum: ['project', 'post'] },
          category: { type: String, default: '' },
          description: { type: String, default: '' },
          body: { type: String, default: '' },
        },
      ],
      default: [],
    },
  },
  { collection: 'templates', timestamps: true, versionKey: false },
)

type TemplateSetDoc = { key: string; items: WritingTemplate[]; updatedAt?: Date }

export const TemplateSet: Model<TemplateSetDoc> =
  (models.TemplateSet as Model<TemplateSetDoc>) || model<TemplateSetDoc>('TemplateSet', TemplateSetSchema)

/** 저장된 양식이 있으면 그것을, 없으면 기본 양식을 돌려줍니다. custom은 기본값이 아닌지 여부. */
export async function loadTemplates(): Promise<{ items: WritingTemplate[]; custom: boolean }> {
  const doc = await TemplateSet.findOne({ key: 'writing' }).lean()
  if (doc?.items?.length) {
    return {
      custom: true,
      items: doc.items.map((t) => ({
        id: t.id, name: t.name, target: t.target, category: t.category ?? '', description: t.description ?? '', body: t.body ?? '',
      })),
    }
  }
  return { items: DEFAULT_TEMPLATES, custom: false }
}

export default TemplateSet
