'use client'

import { useState } from 'react'

/**
 * 쉼표로 구분하는 목록 입력.
 * 입력창에는 사용자가 친 글자를 그대로 두고, 위로는 정리된 배열만 올립니다.
 * (배열을 다시 join해서 보여 주면 쉼표·공백을 치는 순간 지워져 항목을 하나밖에 못 넣습니다.)
 */
export function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [text, setText] = useState(() => value.join(', '))

  const parse = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)

  return (
    <input
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parse(e.target.value))
      }}
      // 포커스를 벗어나면 "a,b ,, c" 같은 입력을 "a, b, c"로 정리해 보여 줍니다.
      onBlur={() => setText(parse(text).join(', '))}
    />
  )
}

export default TagInput
