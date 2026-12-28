import { NavLink } from 'react-router-dom'
import { BrandLogo } from '../../../components/BrandLogo'
import { routes } from '../../../routes'
import { getMainPortalUrl } from '../../../utils/portal'
import '../crm.css'

type CrmHeaderProps = {
  userName?: string
  isAdmin?: boolean
  onLogout: () => void
  isLoggingOut?: boolean
}

export function CrmHeader({
  userName,
  isAdmin = false,
  onLogout,
  isLoggingOut = false,
}: CrmHeaderProps) {
  return (
    <header className="crm-header">
      <div className="crm-header-inner">
        <NavLink to={routes.home} className="crm-brand-link" aria-label="ON Dance Space CRM">
          <BrandLogo size={28} showText={true} />
          <span className="crm-brand-badge">CRM</span>
        </NavLink>

        <nav className="crm-nav" aria-label="Навигация CRM">
          <NavLink to={routes.home} end className={({ isActive }) => `crm-nav-link ${isActive ? 'active' : ''}`}>
            Кабинет организатора
          </NavLink>
          {isAdmin && (
            <NavLink
              to={routes.adminHostApplications}
              className={({ isActive }) => `crm-nav-link ${isActive ? 'active' : ''}`}
            >
              Модерация заявок
            </NavLink>
          )}
          <a href={getMainPortalUrl('/')} className="crm-nav-link">
            Портал танцоров ↗
          </a>
        </nav>

        <div className="crm-header-actions">
          {userName && <span className="crm-user-name">{userName}</span>}
          <button
            type="button"
            className="crm-logout-btn"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? 'Выход…' : 'Выйти'}
          </button>
        </div>
      </div>
    </header>
  )
}
