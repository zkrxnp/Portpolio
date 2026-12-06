/**
 * 프로젝트·기록의 선택지 목록. 관리자 편집기(브라우저)에서도 쓰기 때문에 mongoose를 import하지 않습니다.
 * 모델 파일에서 가져오면 브라우저 번들에 mongoose가 딸려 들어가고, 브라우저판에는
 * mongoose.models가 없어 화면이 열리자마자 "reading 'Project'" 오류로 죽습니다.
 */
export const PROJECT_CATEGORIES = ['시스템', '리버싱', '공급망', '클라우드', 'AI 보안'] as const
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number]

export const PROJECT_VISUALS = ['log', 'trust', 'hex', 'none'] as const

export const PROJECT_STATUSES = ['진행 중', '완료', '중단'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

/**
 * 공부 기록 기본 분류. 관리자가 새로 쓰기에서 분류를 더 만들 수 있고, 만든 분류는 글과 함께 저장됩니다.
 * 그래서 목록은 '기본 분류 + 실제 글에 쓰인 분류'입니다(lib/categories.ts).
 */
export const LOG_CATEGORIES = ['리버싱', '시스템', '공급망', 'CTF', '클라우드', 'AI 보안', '기타'] as const
export type LogCategory = string

/** 새 분류 이름 규칙: 앞뒤 공백 제거, 1~20자, 글자·숫자·공백·일부 기호만. */
export const CATEGORY_MAX = 20
export const CATEGORY_PATTERN = /^[\p{L}\p{N} ._&+·-]+$/u

/** 기본 분류 뒤에 새 분류를 가나다순으로 붙이고, 중복은 뺍니다. */
export function mergeCategories(extra: Iterable<string>): string[] {
  const base: string[] = [...LOG_CATEGORIES]
  const added = [...new Set([...extra].map((c) => c.trim()).filter((c) => c && !base.includes(c)))].sort((a, b) => a.localeCompare(b, 'ko'))
  // '기타'는 늘 맨 끝
  return [...base.filter((c) => c !== '기타'), ...added, '기타']
}
