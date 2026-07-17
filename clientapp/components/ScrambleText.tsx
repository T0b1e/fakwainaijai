'use client'

import { useEffect, useState } from 'react'

const CHARS = '01#$%&*+=?/\\<>[]{}'

export function ScrambleText({
  length = 14,
  intervalMs = 80,
  className,
}: {
  length?: number
  intervalMs?: number
  className?: string
}) {
  const [text, setText] = useState(() => CHARS[0].repeat(length))

  useEffect(() => {
    setText(Array.from({ length }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join(''))
    const id = setInterval(() => {
      setText(Array.from({ length }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join(''))
    }, intervalMs)
    return () => clearInterval(id)
  }, [length, intervalMs])

  return (
    <span className={className} aria-hidden="true">
      {text}
    </span>
  )
}
