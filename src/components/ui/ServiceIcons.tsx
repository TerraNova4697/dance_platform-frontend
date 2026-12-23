import { useId, type SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function GoldDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-stroke`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF5E6" />
        <stop offset="50%" stopColor="#D4AF8C" />
        <stop offset="100%" stopColor="#9E7651" />
      </linearGradient>
      <linearGradient id={`${id}-fill`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F3DEC3" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#B8906D" stopOpacity="0.08" />
      </linearGradient>
    </defs>
  )
}

/** События — Чемпионский кубок с лавровой базой и бриллиантовой звездой */
export function EventTrophyIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path
        d="M7 4.5h10v4.8a5 5 0 0 1-10 0V4.5z"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.5"
      />
      <path d="M7 6H4.2a1.7 1.7 0 0 0-1.7 1.7v.8A3.5 3.5 0 0 0 6 12h1" stroke={`url(#${id}-stroke)`} strokeWidth="1.45" />
      <path d="M17 6h2.8a1.7 1.7 0 0 1 1.7 1.7v.8A3.5 3.5 0 0 1 18 12h-1" stroke={`url(#${id}-stroke)`} strokeWidth="1.45" />
      <path d="M12 14.3v4.2" stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M8.5 18.5h7l1 2.2h-9l1-2.2z" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.45" />
      <path d="M12 6.8l.55 1.25L13.8 8.6l-1.25.55L12 10.4l-.55-1.25L10.2 8.6l1.25-.55L12 6.8z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Регистрация — Стартовый бейдж участника с печатью допуска */
export function RegistrationBibIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <rect x="3.5" y="4.5" width="17" height="15.5" rx="3" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M3.5 9h17" stroke={`url(#${id}-stroke)`} strokeWidth="1.3" strokeOpacity="0.65" />
      <path d="M8 2.8v2.7M16 2.8v2.7" stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M7.5 12.5h4.5M7.5 15.8h3" stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
      <circle cx="15.8" cy="14.6" r="2.8" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
      <path d="M14.6 14.6l.85.85 1.65-1.7" stroke="#FFF5E6" strokeWidth="1.4" />
    </svg>
  )
}

/** Билеты — Премиальный VIP-билет с перфорацией и искрой */
export function TicketPassIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path
        d="M2.5 8.5A2.5 2.5 0 0 1 5 6h14a2.5 2.5 0 0 1 2.5 2.5v1.3a2.2 2.2 0 0 0 0 4.4v1.3A2.5 2.5 0 0 1 19 18H5a2.5 2.5 0 0 1-2.5-2.5v-1.3a2.2 2.2 0 0 0 0-4.4V8.5z"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.5"
      />
      <path d="M8.5 6.5v11" stroke={`url(#${id}-stroke)`} strokeWidth="1.3" strokeDasharray="2 2.2" strokeOpacity="0.7" />
      <path d="M15 9.2l.7 1.55 1.55.7-1.55.7-.7 1.55-.7-1.55-1.55-.7 1.55-.7.7-1.55z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Рейтинги — Корона лидера и чемпионский пьедестал */
export function PodiumRatingsIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path d="M2.5 20.5v-5.5a1 1 0 0 1 1-1h4.5v6.5" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.45" />
      <path d="M9.2 20.5v-9a1 1 0 0 1 1-1h3.6a1 1 0 0 1 1 1v9" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.55" />
      <path d="M16 20.5v-4h4.5a1 1 0 0 1 1 1v3" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.45" />
      <path d="M2 20.5h20" stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
      <path d="M8.8 7.8L8 4.2l2.4 1.8L12 3.5l1.6 2.5L16 4.2l-.8 3.6H8.8z" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
    </svg>
  )
}

/** Онлайн-трансляции — Сценический экран с волнами прямого эфира */
export function LiveStreamIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <rect x="2.8" y="6.8" width="18.4" height="12.4" rx="3" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <polygon points="10.2 10.2 15.6 13 10.2 15.8 10.2 10.2" fill="#FFF5E6" stroke={`url(#${id}-stroke)`} strokeWidth="1.2" />
      <path d="M8 4.2a6.5 6.5 0 0 1 8 0" stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
      <path d="M5.5 2.4a10 10 0 0 1 13 0" stroke={`url(#${id}-stroke)`} strokeWidth="1.2" strokeOpacity="0.55" />
      <circle cx="18.2" cy="9.6" r="1" fill="#F87171" stroke="none" />
    </svg>
  )
}

/** Магазин — Танцевальная туфелька для бальных танцев и блеск */
export function DanceShopIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path
        d="M4 18.5h16.5M5.2 18.5v-4.2c0-.9.8-1.4 1.6-.9l4.5 2.9c1.5.9 3.2 1.3 4.9 1.3h2.8a1.5 1.5 0 0 1 1.5 1.5v-.6M5.2 14.3l1.1-5.6c.2-.9 1.2-1.3 2-.7l3.9 2.9c1.8 1.3 3.9 2.1 6.1 2.4l1.3.2c.8.1 1.4.8 1.4 1.6v3.4"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.5"
      />
      <path d="M7.5 6.8l2.5 2.2" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" />
      <path d="M17.2 3.5l.55 1.25L19 5.3l-1.25.55-.55 1.25-.55-1.25-1.25-.55 1.25-.55.55-1.25z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Обучение — Музыкальность, ритм и искра мастерства */
export function DanceTrainingIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path d="M9.5 17.2V5.8l9.5-2v11.4" stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M9.5 9.2l9.5-2" stroke={`url(#${id}-stroke)`} strokeWidth="1.4" />
      <circle cx="6.8" cy="17.5" r="2.7" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <circle cx="16.3" cy="15.5" r="2.7" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M4.8 4.2l.6 1.35L6.75 6.1l-1.35.55-.6 1.35-.55-1.35-1.35-.55 1.35-.55.55-1.35z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Сообщество — Мировая орбита Dancesport со звездой */
export function CommunityGlobeIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <circle cx="12" cy="12" r="8.5" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.5" stroke={`url(#${id}-stroke)`} strokeWidth="1.3" strokeOpacity="0.8" />
      <path d="M4 9.5h16M4 14.5h16" stroke={`url(#${id}-stroke)`} strokeWidth="1.3" strokeOpacity="0.7" />
      <path d="M18.5 3.5l.5 1.15 1.15.5-1.15.5-.5 1.15-.5-1.15-1.15-.5 1.15-.5.5-1.15z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Экосистема: Десять танцев. Один мир. — Золотая лента бесконечности и искра */
export function EcosystemInfinityIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path
        d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.55"
      />
      <path d="M12 4.2l.45 1 1 .45-1 .45-.45 1-.45-1-1-.45 1-.45.45-1z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Экосистема: Единое сообщество — Танцоры, тренеры и организаторы */
export function EcosystemCommunityIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <circle cx="12" cy="7.5" r="2.6" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M7.5 19.2v-1.7a4.5 4.5 0 0 1 9 0v1.7" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <circle cx="5.8" cy="10" r="1.9" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.85" />
      <path d="M2.8 18.8v-1.1a3.2 3.2 0 0 1 3.4-3.1" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.85" />
      <circle cx="18.2" cy="10" r="1.9" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.85" />
      <path d="M21.2 18.8v-1.1a3.2 3.2 0 0 0-3.4-3.1" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.85" />
    </svg>
  )
}

/** Экосистема: Полный цикл сервисов — Огранённый ромб с орбитальными дугами */
export function EcosystemCycleIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <polygon points="12 6.2 16.8 12 12 17.8 7.2 12 12 6.2" fill={`url(#${id}-fill)`} stroke={`url(#${id}-stroke)`} strokeWidth="1.5" />
      <path d="M4.5 9.2A8.2 8.2 0 0 1 16.2 4.8" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.8" />
      <path d="M19.5 14.8A8.2 8.2 0 0 1 7.8 19.2" stroke={`url(#${id}-stroke)`} strokeWidth="1.35" strokeOpacity="0.8" />
      <circle cx="12" cy="12" r="1.2" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}

/** Экосистема: Развитие по всему миру — Восходящая чемпионская звезда */
export function EcosystemStarIcon(props: IconProps) {
  const id = useId()
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <GoldDefs id={id} />
      <path
        d="M12 3.2l2.15 5.45 5.75.45-4.4 3.75 1.38 5.65L12 15.45 7.12 18.5l1.38-5.65-4.4-3.75 5.75-.45L12 3.2z"
        fill={`url(#${id}-fill)`}
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.5"
      />
      <path d="M12 7.8l.65 1.55 1.55.65-1.55.65L12 12.2l-.65-1.55-1.55-.65 1.55-.65L12 7.8z" fill="#FFF5E6" stroke="none" />
    </svg>
  )
}
