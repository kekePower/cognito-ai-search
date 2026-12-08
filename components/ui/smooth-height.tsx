'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

interface SmoothHeightProps {
  children: React.ReactNode
  /**
   * Optional key that signals a state swap (e.g. "loading" -> "ready").
   * When it changes, height is locked pre-paint in useLayoutEffect and smoothly
   * interpolated to the new natural height with zero extra React re-renders.
   */
  transitionKey?: string | number | boolean
  className?: string
  durationMs?: number
}

/**
 * Cross-browser pre-paint smooth height transition (Firefox, Zen, Chrome, Safari).
 * Runs purely via DOM style transitions with zero extra React state re-renders,
 * avoiding post-paint flashes or duplicate repaints.
 */
export function SmoothHeight({
  children,
  transitionKey,
  className = '',
  durationMs = 420,
}: SmoothHeightProps) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const lastHeightRef = useRef<number | null>(null)
  const prevKeyRef = useRef<string | number | boolean | undefined>(transitionKey)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep lastHeightRef quietly up-to-date while idle (no state updates)
  useEffect(() => {
    const inner = innerRef.current
    if (!inner || typeof ResizeObserver === 'undefined') return

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const outer = outerRef.current
      // Only record resting height when not mid-transition
      if (!outer || outer.style.height === '') {
        lastHeightRef.current = Math.round(entry.contentRect.height)
      }
    })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])

  // Pre-paint height interpolation whenever transitionKey changes
  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    const nextHeight = Math.round(inner.getBoundingClientRect().height)

    // Initial mount: record height without animating
    if (lastHeightRef.current === null) {
      lastHeightRef.current = nextHeight
      prevKeyRef.current = transitionKey
      return
    }

    const keyChanged = prevKeyRef.current !== transitionKey
    prevKeyRef.current = transitionKey

    const prevHeight = lastHeightRef.current
    lastHeightRef.current = nextHeight

    if (!keyChanged || Math.abs(nextHeight - prevHeight) < 2) {
      return
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      outer.style.height = ''
      outer.style.overflow = ''
      outer.style.transition = ''
      return
    }

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    // Lock to previous height BEFORE the browser paints the new content
    outer.style.transition = 'none'
    outer.style.overflow = 'hidden'
    outer.style.height = `${prevHeight}px`

    // Flush layout so the transition starts cleanly from prevHeight
    void outer.offsetHeight

    outer.style.transition = `height ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
    outer.style.height = `${nextHeight}px`

    const cleanup = () => {
      outer.style.height = ''
      outer.style.overflow = ''
      outer.style.transition = ''
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }

    const onEnd = (event: TransitionEvent) => {
      if (event.target === outer && event.propertyName === 'height') {
        outer.removeEventListener('transitionend', onEnd)
        cleanup()
      }
    }

    outer.addEventListener('transitionend', onEnd)
    timerRef.current = setTimeout(() => {
      outer.removeEventListener('transitionend', onEnd)
      cleanup()
    }, durationMs + 80)

    return () => {
      outer.removeEventListener('transitionend', onEnd)
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [transitionKey, durationMs])

  return (
    <div ref={outerRef} className={className}>
      <div ref={innerRef}>{children}</div>
    </div>
  )
}
