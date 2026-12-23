import type { ReactNode, HTMLAttributes } from 'react'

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
  ...rest
}: SurfaceCardProps) {
  const classes = [
    'ods-surface-card',
    interactive ? 'ods-surface-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  )
}
