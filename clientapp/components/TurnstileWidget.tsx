'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import Script from 'next/script'

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string
      reset: (widgetId?: string) => void
      remove: (widgetId?: string) => void
    }
  }
}

export interface TurnstileWidgetHandle {
  /** Fetches a fresh token — needed before any additional verified request beyond the first, since tokens are single-use */
  reset: () => void
}

const TurnstileWidget = forwardRef<TurnstileWidgetHandle, {
  onVerify: (token: string) => void
  onExpire?: () => void
}>(function TurnstileWidget({ onVerify, onExpire }, ref) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | undefined>(undefined)

  function render() {
    if (!containerRef.current || !window.turnstile || widgetId.current) return
    widgetId.current = window.turnstile.render(containerRef.current, {
      sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      action: 'turnstile-spin-v1',
      callback: onVerify,
      'expired-callback': onExpire,
    })
  }

  useImperativeHandle(ref, () => ({
    reset: () => { if (widgetId.current) window.turnstile?.reset(widgetId.current) },
  }))

  useEffect(() => {
    if (window.turnstile) render()
    return () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        onReady={render}
      />
      <div ref={containerRef} />
    </>
  )
})

export default TurnstileWidget
