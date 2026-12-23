import { useEffect, useRef, useState } from 'react'

type AnimatedCounterProps = {
  target: number
  suffix?: string
  durationMs?: number
}

export function AnimatedCounter({ target, suffix = '', durationMs = 1200 }: AnimatedCounterProps) {
  const [value, setValue] = useState(target)
  const ref = useRef<HTMLSpanElement | null>(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated.current) return
        hasAnimated.current = true
        observer.disconnect()

        const start = performance.now()
        const step = (now: number) => {
          const elapsed = now - start
          const progress = Math.min(elapsed / durationMs, 1)
          // Ease out cubic
          const eased = 1 - Math.pow(1 - progress, 3)
          setValue(Math.round(eased * target))
          if (progress < 1) {
            requestAnimationFrame(step)
          }
        }
        setValue(0)
        requestAnimationFrame(step)
      },
      { threshold: 0.35 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [target, durationMs])

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  )
}
