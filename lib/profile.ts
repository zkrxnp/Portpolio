/**
 * 사이트에 보이는 개인 정보와 소개 글을 한곳에 모았습니다.
 *
 * - 값이 있는 항목은 실제 정보입니다(기존 소개 페이지·Notion 활동 기록에서 옮김).
 * - 빈 문자열('')은 "아직 없음"입니다. 화면은 빈 값을 지어내지 않고 '준비 중'으로 표시하거나 그리지 않습니다.
 *   예: 프로필 사진(avatar)이 비어 있으면 이름 첫 글자를 대신 보여 줍니다.
 */
export const profile = {
  name: '정현진',
  handle: 'zkrxnp',
  role: '정보보호학 전공 학생',
  school: '중부대학교 정보보호학전공',
  /** /public 아래 경로. 비어 있으면 이름 첫 글자로 대신합니다. */
  avatar: '',
  interests: ['리버싱', '시스템 해킹', '공급망 보안', 'AI 보안'],
  links: {
    github: 'https://github.com/zkrxnp',
    blog: 'https://hjstu.tistory.com/',
    email: 'cookcoo150@naver.com',
    /** 이력서 PDF 경로나 주소. 비어 있으면 '준비 중'으로 표시합니다. */
    resume: '',
  },
}

export const intro =
  '중부대학교 정보보호학전공에 재학 중입니다. 프로그램이 동작하는 원리를 파악하는 데 관심이 있어 바이너리 분석과 시스템 취약점 분석을 공부하고 있습니다. 최근에는 AI 에이전트 보안과 레드티밍으로 관심을 넓혀가고 있습니다.'

/**
 * 소개 페이지의 글. text가 빈 문자열인 항목은 '작성 예정'으로 표시됩니다.
 * 계기와 목표는 본인이 직접 쓸 내용이라 지어내지 않았습니다.
 */
export type AboutSection = { title: string; text: string }
export const aboutSections: AboutSection[] = [
  {
    title: '공부를 시작한 계기',
    text: '프로그램이 동작하는 원리를 파악하는 데 관심이 있어 바이너리 분석과 시스템 취약점 분석을 공부하기 시작했습니다.',
  },
  {
    title: '앞으로의 기술적 목표',
    text: '',
  },
]

export type SkillGroup = { title: string; items: string[]; note?: string }

/**
 * 기술: 분야별 기본 목록. 각 항목이 쓰인 프로젝트는 Skills 페이지가 프로젝트 스택에서 찾아 붙입니다.
 * 관리자 화면에서 저장하면 DB 값이 이 목록 대신 쓰입니다(lib/models/SiteContent.ts).
 */
export const skillGroups: SkillGroup[] = [
  { title: 'Programming Languages', items: ['C', 'Python', 'x86 Assembly'] },
  { title: 'System & Binary Analysis', items: ['OllyDbg', 'AFL++', 'ASan'] },
  { title: 'Security Tools', items: ['Semgrep', 'Sigstore'] },
  { title: 'Cloud & Infrastructure', items: ['Docker', 'AWS', 'GitHub API'] },
  { title: 'AI Security', items: ['프롬프트 인젝션', 'AI 레드티밍'], note: '발표 주제와 직무동아리 기업 분석으로 다룬 분야입니다.' },
]

/**
 * 관리자 > 소개에서 고치는 글: 홈 첫 화면 소개, 관심 분야 키워드(사이드바·소개 공통), 소개 항목.
 * 저장하기 전에는 위 기본값(intro, profile.interests, aboutSections)을 씁니다(lib/models/SiteContent.ts).
 */
export type AboutContent = { intro: string; interests: string[]; sections: AboutSection[] }
export const DEFAULT_ABOUT: AboutContent = { intro, interests: profile.interests, sections: aboutSections }
