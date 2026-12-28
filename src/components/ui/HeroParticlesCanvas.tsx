import { useEffect, useRef } from 'react'

type Particle = {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
  twinkleSpeed: number
  phase: number
}

export function HeroParticlesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isCoarsePointer = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    let animationId = 0
    let isVisible = true
    let width = 0
    let height = 0
    let mouseX = 0.5
    let mouseY = 0.5
    const particles: Particle[] = []

    const getParticleCount = () => (window.innerWidth < 860 ? 18 : 42)

    const resize = () => {
      const parent = canvas.parentElement
      width = parent ? parent.clientWidth : window.innerWidth
      height = parent ? parent.clientHeight : window.innerHeight
      const dpr = window.innerWidth < 860 ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const initParticles = () => {
      particles.length = 0
      const count = getParticleCount()
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.9 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -(0.18 + Math.random() * 0.42),
          alpha: 0.2 + Math.random() * 0.55,
          twinkleSpeed: 0.012 + Math.random() * 0.025,
          phase: Math.random() * Math.PI * 2,
        })
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!width || !height) return
      mouseX = e.clientX / width
      mouseY = e.clientY / height
    }

    resize()
    initParticles()
    window.addEventListener('resize', resize)
    if (!isCoarsePointer) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true })
    }

    const tick = () => {
      animationId = 0
      if (!isVisible || document.hidden) {
        return
      }
      ctx.clearRect(0, 0, width, height)

      const driftX = (mouseX - 0.5) * 0.45
      const driftY = (mouseY - 0.5) * 0.25

      for (const p of particles) {
        p.x += p.vx + driftX
        p.y += p.vy + driftY
        p.phase += p.twinkleSpeed

        if (p.y < -10) {
          p.y = height + 10
          p.x = Math.random() * width
        }
        if (p.x < -10) p.x = width + 10
        if (p.x > width + 10) p.x = -10

        const currentAlpha = p.alpha * (0.55 + 0.45 * Math.sin(p.phase))
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(232, 200, 165, ${currentAlpha.toFixed(3)})`
        ctx.fill()
      }

      animationId = requestAnimationFrame(tick)
    }

    const start = () => {
      if (!animationId && isVisible && !document.hidden) {
        animationId = requestAnimationFrame(tick)
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting)
        if (isVisible) {
          start()
        } else if (animationId) {
          cancelAnimationFrame(animationId)
          animationId = 0
        }
      },
      { threshold: 0.01 }
    )
    observer.observe(canvas)

    const handleVisibility = () => {
      if (!document.hidden) start()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    start()

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      if (animationId) cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
      if (!isCoarsePointer) {
        window.removeEventListener('mousemove', handleMouseMove)
      }
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="hero-particles-canvas"
      aria-hidden="true"
    />
  )
}
