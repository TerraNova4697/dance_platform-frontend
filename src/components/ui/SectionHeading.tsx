import type { ReactNode } from 'react'

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  lead?: ReactNode
  align?: 'left' | 'center'
  as?: 'h1' | 'h2' | 'h3'
  titleId?: string
  className?: string
  titleClassName?: string
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  as: HeadingTag = 'h2',
  titleId,
  className = '',
  titleClassName = '',
}: SectionHeadingProps) {
  return (
    <div
      className={[
        'ods-section-heading',
        align === 'center' ? 'ods-section-heading--center' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {eyebrow && <span className="ods-eyebrow">{eyebrow}</span>}
      <HeadingTag id={titleId} className={['ods-gold-heading', titleClassName].filter(Boolean).join(' ')}>
        {title}
      </HeadingTag>
      {lead && <p className="ods-lead">{lead}</p>}
    </div>
  )
}
