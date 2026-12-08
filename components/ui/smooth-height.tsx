'use client'

import { useEffect, useRef, useState } from 'react'

interface SmoothHeightProps {
  children: React.ReactNode
  className?: string
  durationMs?: number
}

/**
 * Smoothly animates container height across dynamic content changes (e.g. loading
 * skeleton -> rendered AI response) in all browsers including Firefox and Safari.
 * Releases back to `height: auto; overflow: visible` once settled so focus rings
 * and popovers are never clipped.
 */
export function SmoothHeight({
  children,
  className = '',
  durationMs = 420,
}: SmoothHeightProps) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const prevHeightRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [heightStyle, setHeightStyle] = useState<number | 'auto'>('auto')
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    const inner = innerRef.current
    if (!inner || typeof ResizeObserver === 'undefined') return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const nextHeight = Math.round(entry.contentRect.height)

      if (prevHeightRef.current === null) {
        prevHeightRef.current = nextHeight
        return
      }

      const prevHeight = prevHeightRef.current
      if (Math.abs(nextHeight - prevHeight) < 2) {
        return
      }

      prevHeightRef.current = nextHeight

      if (reducedMotion) {
        setHeightStyle('auto')
        setIsAnimating(false)
        return
      }

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (timerRef.current !== null) clearTimeout(timerRef.current)

      // Lock to current rendered height before transitioning to target height
      const currentVisualHeight = outerRef.current
        ? Math.round(outerRef.current.getBoundingClientRect().height)
        : prevHeight

      setIsAnimating(true)
      setHeightStyle(currentVisualHeight)

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = requestAnimationFrame(() => {
          setHeightStyle(nextHeight)
        })
      })

      timerRef.current = setTimeout(() => {
        setHeightStyle('auto')
        setIsAnimating(false)
      }, durationMs + 40)
    })

    observer.observe(inner)

    return () => {
      observer.disconnect()
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [durationMs])

  return (
    <div
      ref={outerRef}
      className={className}
      style={{
        height: heightStyle === 'auto' ? 'auto' : `${heightStyle}px`,
        overflow: isAnimating ? 'hidden' : 'visible',
        transition: isAnimating
          ? `height ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
          : undefined,
      }}
    >
      <div ref={innerRef}>{children}</div>
    </div>
  )
}
