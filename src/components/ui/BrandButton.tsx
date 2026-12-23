import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

type BrandButtonBaseProps = {
  variant?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  className?: string
  children: ReactNode
}

type BrandButtonAsButton = BrandButtonBaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: undefined
    href?: undefined
  }

type BrandButtonAsLink = BrandButtonBaseProps & {
  to: string
  href?: undefined
  ariaLabel?: string
}

type BrandButtonAsAnchor = BrandButtonBaseProps & {
  href: string
  to?: undefined
  target?: string
  rel?: string
  download?: string
}

export type BrandButtonProps = BrandButtonAsButton | BrandButtonAsLink | BrandButtonAsAnchor

export function BrandButton(props: BrandButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    className = '',
    children,
  } = props

  const classes = [
    'ods-btn',
    `ods-btn--${variant}`,
    `ods-btn--${size}`,
    fullWidth ? 'ods-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} className={classes} aria-label={props.ariaLabel}>
        {children}
      </Link>
    )
  }

  if ('href' in props && props.href !== undefined) {
    return (
      <a
        href={props.href}
        className={classes}
        target={props.target}
        rel={props.rel}
        download={props.download}
      >
        {children}
      </a>
    )
  }

  const buttonProps = { ...props } as Record<string, unknown>
  delete buttonProps.variant
  delete buttonProps.size
  delete buttonProps.fullWidth
  delete buttonProps.className
  delete buttonProps.children
  const buttonType = (props.type ?? 'button') as 'button' | 'submit' | 'reset'
  delete buttonProps.type
  return (
    <button
      type={buttonType}
      className={classes}
      {...(buttonProps as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  )
}
