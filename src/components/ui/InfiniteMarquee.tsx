import { Fragment } from 'react'

type InfiniteMarqueeProps = {
  items: string[]
  className?: string
}

export function InfiniteMarquee({ items, className = '' }: InfiniteMarqueeProps) {
  const renderTrack = (keyPrefix: string) => (
    <div className="ods-marquee-track" aria-hidden={keyPrefix === 'dup'}>
      {items.map((item, idx) => (
        <Fragment key={`${keyPrefix}-${idx}`}>
          <span className="ods-marquee-item">{item}</span>
          <span className="ods-marquee-sep" aria-hidden="true">✦</span>
        </Fragment>
      ))}
    </div>
  )

  return (
    <div className={['ods-marquee', className].filter(Boolean).join(' ')} aria-label="Ключевые направления и города">
      <div className="ods-marquee-inner">
        {renderTrack('main')}
        {renderTrack('dup')}
      </div>
    </div>
  )
}
