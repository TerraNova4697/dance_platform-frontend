import { useEffect, useRef } from 'react'

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let rafId = 0

    const update = () => {
      rafId = 0
      const bar = barRef.current
      if (!bar) return
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const ratio = docHeight <= 0 ? 0 : Math.min(1, Math.max(0, scrollTop / docHeight))
      bar.style.transform = `scaleX(${ratio})`
    }

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [])

  return (
    <div className="ods-scroll-progress" aria-hidden="true">
      <div ref={barRef} className="ods-scroll-progress-bar" />
    </div>
  )
}
