/**
 * 서버·DB 없이 도는 단위 테스트: 입력 검증, 마크다운 렌더링·목차, 활동 연도 묶음·분류.
 */
import { guestbookInput, projectInput, projectQuery, logQuery, postInput, cleanText, templatesInput, activitiesInput, skillsInput, aboutInput } from '../lib/validation'
import { isBot, isSameSite, kstDay, lastDays, nextKstMidnight } from '../lib/views'
import { DEFAULT_TEMPLATES, pickTemplate } from '../lib/templates'
import { groupByYear, activities, ACTIVITY_GROUPS } from '../lib/activities'
import { renderMarkdown, wikiSlug, sectionsFrom, withSectionIds, problemFrom, excerptFrom } from '../lib/markdown'
import { mergeCategories } from '../lib/constants'
import { skillGroups, DEFAULT_ABOUT } from '../lib/profile'

let pass = 0
let fail = 0
function check(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log('  ok  ', name) }
  else { fail++; console.log('  FAIL', name, extra) }
}
const okParse = (schema: { safeParse: (v: unknown) => { success: boolean } }, v: unknown) => schema.safeParse(v).success

console.log('\n[방명록 입력]')
check('정상 입력 통과', okParse(guestbookInput, { name: '현진', message: '안녕하세요' }))
check('공백만 있는 이름 거부', !okParse(guestbookInput, { name: '   ', message: '안녕하세요' }))
check('공백만 있는 메시지 거부', !okParse(guestbookInput, { name: 'a', message: ' \n\t ' }))
check('보이지 않는 문자만 있는 이름 거부', !okParse(guestbookInput, { name: '​​', message: '안녕하세요' }))
check('메시지 1자 거부', !okParse(guestbookInput, { name: 'a', message: 'x' }))
check('메시지 501자 거부', !okParse(guestbookInput, { name: 'a', message: 'x'.repeat(501) }))
check('이름 41자 거부', !okParse(guestbookInput, { name: 'x'.repeat(41), message: '안녕하세요' }))
check('이름이 문자열이 아니면 거부(연산자 객체)', !okParse(guestbookInput, { name: { $ne: '' }, message: '안녕하세요' }))
const gb = guestbookInput.parse({ name: '  a\n\nb  ', message: '  <script>alert(1)</script>  ' })
check('이름의 줄바꿈은 공백 하나로', gb.name === 'a b', JSON.stringify(gb.name))
check('HTML은 지우지 않고 텍스트로 보관(출력 시 이스케이프)', gb.message === '<script>alert(1)</script>')
check('cleanText: 제어 문자 제거', cleanText('a\u0000b‮c') === 'abc')

console.log('\n[프로젝트 입력: 링크·이미지]')
const base = { title: 't', summary: 's', category: '시스템' }
check('https 저장소 링크 통과', okParse(projectInput, { ...base, links: { repo: 'https://github.com/x/y' } }))
check('javascript: 링크 거부', !okParse(projectInput, { ...base, links: { repo: 'javascript:alert(1)' } }))
check('data: 링크 거부', !okParse(projectInput, { ...base, links: { writeup: 'data:text/html,x' } }))
check('사이트 경로 썸네일 통과', okParse(projectInput, { ...base, thumbnail: '/images/trustgate.png' }))
check('프로토콜 상대 썸네일(//evil) 거부', !okParse(projectInput, { ...base, thumbnail: '//evil.com/x.png' }))
check('http(비암호) 썸네일 거부', !okParse(projectInput, { ...base, thumbnail: 'http://x.com/a.png' }))
check('없는 상태 값 거부', !okParse(projectInput, { ...base, status: 'done' }))

console.log('\n[조회 쿼리]')
check('기본값', JSON.stringify(projectQuery.parse({})) === JSON.stringify({ q: '', category: '', tech: '', status: '', sort: 'featured', page: 1, limit: 12 }))
check('없는 정렬 키 거부', !okParse(projectQuery, { sort: 'password' }))
check('page=0 거부', !okParse(projectQuery, { page: '0' }))
check('limit 상한(50) 초과 거부', !okParse(projectQuery, { limit: '1000' }))
check('없는 분야 거부', !okParse(projectQuery, { category: '해킹' }))
check('검색어 100자 초과 거부', !okParse(logQuery, { q: 'x'.repeat(101) }))
check('기록 정렬 oldest 허용', okParse(logQuery, { sort: 'oldest' }))
check('관련 프로젝트 id 형식 검사', !okParse(postInput, { title: 't', relatedProjectIds: ['../etc'] }))

console.log('\n[마크다운: 위키링크 · 콜아웃]')
const md = (s: string) => renderMarkdown(s).trim()
check('[[slug]] → /go/slug 내부 링크', md('[[trustgate]]').includes('<a class="internal-link" href="/go/trustgate">trustgate</a>'))
check('[[slug|이름]] → 이름 표시', md('[[sudo-nday|sudo 분석]]').includes('>sudo 분석</a>'))
check('코드 안의 [[...]]는 링크 아님', !md('`[[x]]`\n\n```\n[[y]]\n```').includes('internal-link'))
check('위키링크 이름의 HTML은 이스케이프', !md('[[x|<img src=x onerror=alert(1)>]]').includes('<img'))
check('위키링크 경로 조작 무력화', md('[[../../etc/passwd]]').includes('href="/go/etcpasswd"'))
check('콜아웃 [!warning] 렌더', md('> [!warning] 주의\n> 본문').includes('class="callout callout-warning"'))
check('모르는 콜아웃 종류는 note로', md('> [!zzz] t\n> b').includes('callout-note'))
const injected = md('> [!a" onclick="x] t\n> b')
check('따옴표 낀 콜아웃 종류는 콜아웃 아님 · 태그 속성으로 안 들어감', !injected.includes('callout') && !/<[^>]*\sonclick=/i.test(injected), injected)
check('wikiSlug: 공백→하이픈, 기호 제거', wikiSlug(' Trust Gate!! ') === 'trust-gate')

console.log('\n[활동 연도 묶음]')
const groups = groupByYear(activities)
check('기록 수 보존', groups.reduce((n, g) => n + g.items.length, 0) === activities.length)
check('순서 보존', groups.flatMap((g) => g.items).every((a, i) => a === activities[i]))
check('날짜 없는 항목은 앞 연도에 붙음', groups.find((g) => g.items.some((a) => a.title === '안랩 기업 탐방'))?.year === '2025')

console.log('\n[상세 페이지: 목차 · 문제 문단]')
const body = '## 왜 시작했나\n\n설치 전에 **출처**를 확인할 방법이 없었습니다.\n\n```\n## 코드 안 제목\n```\n\n## 배운 것\n\n끝'
check('## 제목만 목차로 (코드 블록 안 제외)', JSON.stringify(sectionsFrom(body)) === JSON.stringify(['왜 시작했나', '배운 것']), JSON.stringify(sectionsFrom(body)))
const ids = withSectionIds(renderMarkdown(body))
check('h2에 순서대로 sec-n id', ids.includes('<h2 id="sec-1">') && ids.includes('<h2 id="sec-2">') && !ids.includes('sec-3'))
check('바깥 링크는 새 탭 + rel', md('[x](https://example.com)').includes('target="_blank"') && md('[x](https://example.com)').includes('rel="noopener noreferrer"'))
check('사이트 안 링크는 같은 탭', !md('[x](/projects/a)').includes('target=') && !md('<a href="/a" target="_blank">x</a>').includes('target='))
check('src가 지워진 이미지는 태그째 제거', !md('<img src=x>').includes('<img') && !md('![a](javascript:alert(1))').includes('<img'))
check('정상 이미지는 그대로', md('![a](/img/a.png)').includes('<img src="/img/a.png" alt="a">'))
check('본문이 넣은 id 속성은 sanitize로 제거',!renderMarkdown('<h2 id="x">a</h2>').includes('id="x"'))
check('문제 문단: "왜" 섹션의 첫 문단, 마크다운 기호 제거', problemFrom(body) === '설치 전에 출처를 확인할 방법이 없었습니다.', problemFrom(body))
check('문제 문단: 해당 섹션 없으면 빈 문자열', problemFrom('## 구성\n\n내용') === '')
check('문제 문단: 하이픈·밑줄·링크 보존', problemFrom('## 왜\n\n[CVE-2023-22809](https://x) 와 N-day, sudo_edit') === 'CVE-2023-22809 와 N-day, sudo_edit')

console.log('\n[자동 요약]')
check('양식만 있으면 빈 요약', excerptFrom(DEFAULT_TEMPLATES.find((t) => t.id === 'post-learning')!.body) === '', excerptFrom(DEFAULT_TEMPLATES.find((t) => t.id === 'post-learning')!.body))
check('빈 항목("- 기간:")은 건너뜀', excerptFrom('## 개요\n\n- 기간:\n- 장소:\n\nUPX로 압축된 바이너리를 풀었다.') === 'UPX로 압축된 바이너리를 풀었다.')
check('제목은 빼고 문장만', excerptFrom('## 개념\n\n스택 버퍼 오버플로를 정리함.\n\n## 실습\n\n직접 재현함.') === '스택 버퍼 오버플로를 정리함. 직접 재현함.')
check('하이픈·밑줄 보존, 링크는 글자만', excerptFrom('[CVE-2023-22809](https://x)는 sudo_edit와 **N-day** 분석') === 'CVE-2023-22809는 sudo_edit와 N-day 분석')
check('코드 블록 제외', excerptFrom('```c\nint x;\n```\n\n본문') === '본문')
check('180자에서 자르고 …', excerptFrom('가'.repeat(300)).length === 181 && excerptFrom('가'.repeat(300)).endsWith('…'))

console.log('\n[공부 기록 분류]')
check('새 분류 허용', okParse(postInput, { title: 't', category: '포렌식' }))
check('분류 앞뒤 공백 정리', postInput.parse({ title: 't', category: '  웹 해킹 ' }).category === '웹 해킹')
check('빈 분류 거부', !okParse(postInput, { title: 't', category: '   ' }))
check("'전체'는 분류로 못 씀", !okParse(postInput, { title: 't', category: '전체' }))
check('21자 이상 거부', !okParse(postInput, { title: 't', category: '가'.repeat(21) }))
check('꺾쇠·슬래시 같은 기호 거부', !okParse(postInput, { title: 't', category: '<b>x</b>' }) && !okParse(postInput, { title: 't', category: 'a/b' }))
check('분류 생략 시 기타', postInput.parse({ title: 't' }).category === '기타')
const merged = mergeCategories(['포렌식', 'CTF', ' 웹 해킹 ', '포렌식'])
check('목록 합치기: 기본 + 새 분류(중복 제거) + 기타는 맨 끝', merged.at(-1) === '기타' && merged.filter((c) => c === '포렌식').length === 1 && merged.includes('웹 해킹') && merged.indexOf('CTF') < merged.indexOf('포렌식'), JSON.stringify(merged))

console.log('\n[활동 분류]')
const grouped = ACTIVITY_GROUPS.flatMap((g) => g.kinds)
check('학력 외 모든 활동이 어느 분류에 들어감', activities.filter((a) => a.kind !== '학력').every((a) => grouped.includes(a.kind)))
check('활동 링크는 /blog가 아닌 새 주소', activities.every((a) => !a.href?.startsWith('/blog')))

console.log('\n[조회수 판정]')
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
check('일반 브라우저는 사람', !isBot(CHROME))
check('검색 봇·curl·빈 UA는 제외', isBot('Googlebot/2.1') && isBot('curl/8.4.0') && isBot('') && isBot(null))
check('링크 미리보기 봇 제외', isBot('facebookexternalhit/1.1') && isBot('Slackbot-LinkExpanding 1.0'))
const H = (o: Record<string, string>) => new Headers(o)
check('같은 출처 요청은 셈', isSameSite(H({ 'sec-fetch-site': 'same-origin' }), 'http://x'))
check('다른 사이트에서 온 요청은 안 셈', !isSameSite(H({ 'sec-fetch-site': 'cross-site' }), 'http://x'))
check('Sec-Fetch 없으면 Origin으로 판정', isSameSite(H({ origin: 'http://x' }), 'http://x') && !isSameSite(H({ origin: 'http://evil' }), 'http://x'))
check('헤더가 하나도 없으면 안 셈', !isSameSite(H({}), 'http://x'))
check('한국 시간 날짜: UTC 15시는 다음 날', kstDay(new Date('2026-12-05T15:00:00Z')) === '2026-12-06')
check('한국 시간 날짜: UTC 14:59는 같은 날', kstDay(new Date('2026-12-05T14:59:00Z')) === '2026-12-05')
const days14 = lastDays(14, new Date('2026-12-06T03:00:00Z'))
check('최근 14일: 오래된 날부터 오늘까지', days14.length === 14 && days14[0] === '2026-11-23' && days14[13] === '2026-12-06', JSON.stringify(days14))
check('중복 표식 만료 = 다음 한국 자정', nextKstMidnight(new Date('2026-12-06T03:00:00Z')).toISOString() === '2026-12-06T15:00:00.000Z')

console.log('\n[글 양식]')
check('기본 양식은 검증 통과', okParse(templatesInput, { items: DEFAULT_TEMPLATES }))
check('양식 id 중복 거부', !okParse(templatesInput, { items: [...DEFAULT_TEMPLATES, DEFAULT_TEMPLATES[0]] }))
check('한쪽 위치 양식이 하나도 없으면 거부', !okParse(templatesInput, { items: DEFAULT_TEMPLATES.filter((t) => t.target === 'post') }))
check('양식의 분류도 이름 규칙 적용', !okParse(templatesInput, { items: DEFAULT_TEMPLATES.map((t, i) => (i === 1 ? { ...t, category: '<x>' } : t)) }))
check('프로젝트 글 양식 = 개요 · 목적 · 목표 · 진행 과정 · 결과물',
  JSON.stringify(sectionsFrom(pickTemplate(DEFAULT_TEMPLATES, 'project')!.body)) ===
  JSON.stringify(['프로젝트 개요', '목적', '목표', '진행 과정', '결과물']))
check('분류에 맞는 양식 선택(CTF → CTF 풀이)', pickTemplate(DEFAULT_TEMPLATES, 'post', 'CTF')?.id === 'post-ctf')
check('맞는 양식 없는 분류는 기본 양식(학습 내용)', pickTemplate(DEFAULT_TEMPLATES, 'post', '기타')?.id === 'post-learning')
check('학습 내용 = 개념 · 실습 내용', JSON.stringify(sectionsFrom(DEFAULT_TEMPLATES.find((t) => t.id === 'post-learning')!.body)) === JSON.stringify(['개념', '실습 내용']))
check('발표 내용 정리 = 발표 제목 · 내용', JSON.stringify(sectionsFrom(DEFAULT_TEMPLATES.find((t) => t.id === 'post-presentation')!.body)) === JSON.stringify(['발표 제목', '내용']))
check('목적 섹션이 프로젝트 카드의 해결하려던 문제로', problemFrom('## 목적\n\n설치 전 검증이 없었음.') === '설치 전 검증이 없었음.')
check('프로젝트 양식은 분류와 무관', pickTemplate(DEFAULT_TEMPLATES, 'project', 'CTF')?.id === 'project-basic')

console.log('\n[활동·기술 목록 입력]')
const actParsed = activitiesInput.safeParse({ items: activities })
check('기본 활동 목록이 그대로 통과', actParsed.success && JSON.stringify(actParsed.data.items) === JSON.stringify(activities))
const skillParsed = skillsInput.safeParse({ items: skillGroups })
check('기본 기술 목록이 그대로 통과', skillParsed.success && JSON.stringify(skillParsed.data.items) === JSON.stringify(skillGroups))
const act = (a: Record<string, unknown>) => ({ items: [{ date: '2026', kind: '발표', title: '세미나', ...a }] })
check('javascript: 링크 거부', !okParse(activitiesInput, act({ href: 'javascript:alert(1)' })))
check('// 링크 거부', !okParse(activitiesInput, act({ href: '//evil.example' })))
check('사이트 경로·https 링크 허용', okParse(activitiesInput, act({ href: '/projects/x' })) && okParse(activitiesInput, act({ href: 'https://a.b/c' })))
check('없는 분류 거부', !okParse(activitiesInput, act({ kind: '기타' })))
check('빈 활동 이름 거부', !okParse(activitiesInput, act({ title: '  ' })))
check('빈 설명·링크는 저장하지 않음', JSON.stringify(activitiesInput.parse(act({ detail: ' ', href: '' })).items[0]) === JSON.stringify({ date: '2026', kind: '발표', title: '세미나' }))
check('기술 분야 이름 중복 거부', !okParse(skillsInput, { items: [{ title: 'A', items: [] }, { title: 'A', items: ['C'] }] }))
check('빈 기술 이름 거부', !okParse(skillsInput, { items: [{ title: 'A', items: [' '] }] }))

console.log('\n[소개 글 입력]')
const aboutParsed = aboutInput.safeParse(DEFAULT_ABOUT)
check('기본 소개 글이 그대로 통과', aboutParsed.success && JSON.stringify(aboutParsed.data) === JSON.stringify(DEFAULT_ABOUT))
check('빈 홈 소개 거부', !okParse(aboutInput, { ...DEFAULT_ABOUT, intro: ' ' }))
check('관심 분야 중복 거부', !okParse(aboutInput, { ...DEFAULT_ABOUT, interests: ['리버싱', '리버싱'] }))
check('빈 항목 제목 거부', !okParse(aboutInput, { ...DEFAULT_ABOUT, sections: [{ title: '', text: '글' }] }))
check('빈 항목 글은 허용(작성 예정)', okParse(aboutInput, { ...DEFAULT_ABOUT, sections: [{ title: '목표', text: '' }] }))
check('줄바꿈은 유지', aboutInput.parse({ ...DEFAULT_ABOUT, sections: [{ title: 'a', text: '첫 문단\n\n둘째 문단' }] }).sections[0].text === '첫 문단\n\n둘째 문단')

console.log(`\n${pass} passed, ${fail} failed\n`)
process.exit(fail === 0 ? 0 : 1)
