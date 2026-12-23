import type { ReactNode, HTMLAttributes, MouseEvent } from 'react'

type SurfaceCardProps = {
  children: ReactNode
  interactive?: boolean
  as?: 'div' | 'section' | 'article'
} & HTMLAttributes<HTMLElement>

export function SurfaceCard({
  children,
  interactive = false,
  as: Tag = 'div',
  className = '',
  onMouseMove,
  ...rest
}: SurfaceCardProps) {
  const classes = [
    'ods-surface-card',
    interactive ? 'ods-surface-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (interactive) {
      const rect = e.currentTarget.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100
      e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`)
      e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`)
    }
    onMouseMove?.(e)
  }

  return (
    <Tag className={classes} onMouseMove={handleMouseMove} {...rest}>
      {children}
    </Tag>
  )
}
