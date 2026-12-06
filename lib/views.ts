/**
 * 조회수 판정 규칙. 순수 함수만 두어 단위 테스트에서 DB 없이 확인합니다.
 *
 * 한 번의 조회로 세는 조건
 * 1. 사람의 브라우저일 것: 알려진 봇·크롤러·링크 미리보기 User-Agent는 세지 않음
 * 2. 우리 사이트에서 보낸 요청일 것: 다른 사이트가 방문자 브라우저로 숫자를 올리지 못하게
 * 3. 관리자 본인이 아닐 것: 글을 고치며 확인하는 조회가 섞이지 않게
 * 4. 같은 방문자(IP 해시)가 같은 글을 오늘 처음 볼 것: 새로고침은 한 번으로
 */

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse|curl|wget|python-requests|httpclient|axios|node-fetch|go-http|java\//i

export function isBot(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 10) return true
  return BOT_UA.test(ua)
}

/**
 * 브라우저가 붙이는 Sec-Fetch-Site / Origin으로 같은 사이트 요청인지 봅니다.
 * 둘 다 없으면(브라우저 밖 도구) 세지 않습니다. 헤더는 위조할 수 있으므로
 * 이것만으로 막는 것이 아니라 4번(방문자당 하루 1회)과 IP당 상한이 함께 받칩니다.
 */
export function isSameSite(headers: Headers, selfOrigin: string): boolean {
  const site = headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  const origin = headers.get('origin')
  return origin === selfOrigin
}

/** 한국 시간 기준 날짜 YYYY-MM-DD */
export function kstDay(date: Date = new Date()): string {
  return new Date(date.getTime() + 9 * 3600_000).toISOString().slice(0, 10)
}

/** 오늘부터 거꾸로 n일의 날짜 목록(오래된 날짜가 앞) */
export function lastDays(n: number, now: Date = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => kstDay(new Date(now.getTime() - (n - 1 - i) * 86400_000)))
}

/** 다음 한국 자정. 중복 표식은 이때 만료되어 "하루 1회"가 날짜 경계와 맞습니다. */
export function nextKstMidnight(now: Date = new Date()): Date {
  const day = kstDay(now)
  return new Date(Date.parse(`${day}T00:00:00+09:00`) + 86400_000)
}

export const VIEW_TYPES = ['project', 'post'] as const
