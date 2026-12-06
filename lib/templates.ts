/**
 * 글 양식(레이아웃). 새로 쓰기 화면에서 올릴 위치(프로젝트 / 공부 기록)와 분류에 맞는 양식을
 * 본문에 채워 줍니다. 관리자 > 양식에서 고치면 DB에 저장된 목록이 이 기본값을 대신합니다.
 *
 * 브라우저(편집기)에서도 쓰므로 mongoose를 import하지 않습니다.
 */

export type TemplateTarget = 'project' | 'post'

export type WritingTemplate = {
  id: string
  name: string
  target: TemplateTarget
  /** 공부 기록 전용. 이 분류를 고르면 이 양식이 자동으로 선택되고, 양식을 고르면 분류도 맞춰집니다. */
  category: string
  description: string
  body: string
}

export const TARGET_LABEL: Record<TemplateTarget, string> = { project: '프로젝트', post: '공부 기록' }

export const DEFAULT_TEMPLATES: WritingTemplate[] = [
  {
    id: 'project-basic',
    name: '프로젝트 글',
    target: 'project',
    category: '',
    description: '프로젝트 개요 → 목적 → 목표 → 진행 과정 → 결과물',
    body: `## 프로젝트 개요

- 기간:
- 인원 / 담당:
- 한 줄 소개:

## 목적

이 프로젝트로 해결하려던 문제와 시작한 이유를 정리함.

## 목표

-

## 진행 과정

### 1단계

### 2단계

## 결과물

- 결과:
- 링크:
`,
  },
  {
    id: 'post-learning',
    name: '학습 내용',
    target: 'post',
    category: '',
    description: '공부한 개념과 실습 내용',
    body: `## 개념

### 핵심 개념

## 실습 내용

### 환경

### 과정

\`\`\`bash
\`\`\`

### 결과
`,
  },
  {
    id: 'post-presentation',
    name: '발표 내용 정리',
    target: 'post',
    category: '',
    description: '발표 제목과 내용 정리',
    body: `## 발표 제목

- 일시 / 장소:
- 발표자:

## 내용

### 주요 내용

### 질의응답

### 느낀 점
`,
  },
  {
    id: 'post-study',
    name: '공부 정리',
    target: 'post',
    category: '',
    description: '개념을 공부하고 정리할 때',
    body: `## 학습 목표

## 핵심 개념

### 개념 1

## 실습

\`\`\`bash
\`\`\`

## 정리

-

## 참고 자료

-
`,
  },
  {
    id: 'post-ctf',
    name: 'CTF 풀이',
    target: 'post',
    category: 'CTF',
    description: '문제 하나의 풀이 과정',
    body: `## 문제 개요

- 대회 / 문제:
- 분야:
- 주어진 것:

## 분석

## 풀이

\`\`\`python
\`\`\`

## 결과

## 배운 점

-
`,
  },
  {
    id: 'post-reversing',
    name: '리버싱 분석',
    target: 'post',
    category: '리버싱',
    description: '바이너리를 정적·동적으로 분석할 때',
    body: `## 분석 대상

- 파일:
- 환경:
- 목표:

## 정적 분석

## 동적 분석

## 결과

## 배운 점

-
`,
  },
  {
    id: 'post-vuln',
    name: '취약점 분석',
    target: 'post',
    category: '시스템',
    description: 'CVE 등 알려진 취약점의 원인과 재현',
    body: `## 개요

- 식별자(CVE):
- 영향 범위:
- 위험도:

## 원인

## 재현 환경

## 재현 과정

## 대응 및 패치

## 참고 자료

-
`,
  },
  {
    id: 'post-activity',
    name: '활동 후기',
    target: 'post',
    category: '',
    description: '세미나, 행사, 교육 참가 기록',
    body: `## 개요

- 일시:
- 장소 / 주최:

## 주요 내용

## 인상 깊었던 점

## 앞으로 적용할 점

-
`,
  },
]

/** 올릴 위치와 분류에 가장 맞는 양식. 분류가 같은 양식 → 분류가 비어 있는 양식 → 같은 위치의 첫 양식 순서. */
export function pickTemplate(
  list: WritingTemplate[],
  target: TemplateTarget,
  category = '',
): WritingTemplate | undefined {
  const own = list.filter((t) => t.target === target)
  return (
    (category ? own.find((t) => t.category === category) : undefined) ??
    own.find((t) => !t.category) ??
    own[0]
  )
}
