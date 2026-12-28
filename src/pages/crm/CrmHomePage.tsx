import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FrappeApiError } from '../../api/frappe'
import { getCabinetContext } from '../../api/trainerCabinet'
import { LoadingScreen } from '../../components/LoadingScreen'
import { BrandButton } from '../../components/ui/BrandButton'
import { useAuthStore } from '../../stores/authStore'
import { routes } from '../../routes'
import { HostApplicationSection } from '../host/HostApplicationSection'
import { HostDashboardView } from '../host/HostDashboardPage'
import { CrmHeader } from './components/CrmHeader'
import './crm.css'

export function CrmHomePage() {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const contextQuery = useQuery({
    queryKey: ['crm', 'cabinet-context'],
    queryFn: getCabinetContext,
  })

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate(routes.login, { replace: true })
    } catch {
      setIsLoggingOut(false)
    }
  }

  if (contextQuery.isPending) {
    return <LoadingScreen />
  }

  const context = contextQuery.data
  const error = contextQuery.error
    ? contextQuery.error instanceof FrappeApiError
      ? contextQuery.error.message
      : 'Не удалось загрузить данные CRM-кабинета.'
    : null

  const person = context?.person
  const roles = context?.roles
  const displayName = person
    ? `${person.first_name || ''} ${person.last_name || ''}`.trim() || person.email || undefined
    : undefined

  return (
    <div className="crm-page">
      <CrmHeader
        userName={displayName}
        isAdmin={Boolean(roles?.is_admin)}
        onLogout={() => void handleLogout()}
        isLoggingOut={isLoggingOut}
      />

      <main className="crm-main">
        {error && (
          <div className="crm-error-banner" role="alert">
            {error}
          </div>
        )}

        {roles?.is_admin && (
          <div className="crm-admin-banner">
            <div>
              <strong>Панель модератора платформы</strong>
              <p>У вас есть доступ к рассмотрению заявок организаторов и клубов.</p>
            </div>
            <BrandButton to={routes.adminHostApplications} variant="primary" size="sm">
              <span>Открыть заявки</span>
            </BrandButton>
          </div>
        )}

        {roles?.is_host ? (
          <HostDashboardView />
        ) : person ? (
          <HostApplicationSection
            person={person}
            hostStatus={context?.host}
            onReloadContext={async () => {
              await contextQuery.refetch()
            }}
          />
        ) : null}
      </main>
    </div>
  )
}
