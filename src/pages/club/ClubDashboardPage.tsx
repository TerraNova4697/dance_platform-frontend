import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FrappeApiError } from '../../api/frappe'
import { getMyClubStatus, type ClubStatusResponse } from '../../api/clubCabinet'
import { LoadingScreen } from '../../components/LoadingScreen'
import { DashboardHeader } from '../dashboard/components/DashboardHeader'
import { routes } from '../../routes'
import { useAuthStore } from '../../stores/authStore'
import { ClubDashboardView } from './ClubDashboardView'
import { ClubApplicationSection } from './ClubApplicationSection'
import './club.css'

export function ClubDashboardPage() {
  const navigate = useNavigate()
  const person = useAuthStore((s) => s.person)
  const logout = useAuthStore((s) => s.logout)

  const [loading, setLoading] = useState(true)
  const [clubStatus, setClubStatus] = useState<ClubStatusResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadStatus = useCallback(async () => {
    try {
      const res = await getMyClubStatus()
      setClubStatus(res)
      setError(null)
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) {
        setError(err.message)
      } else {
        setError('Не удалось загрузить статус клуба.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const run = async () => {
      try {
        const res = await getMyClubStatus()
        if (!isMounted) return
        setClubStatus(res)
        setError(null)
      } catch (err: unknown) {
        if (!isMounted) return
        if (err instanceof FrappeApiError) {
          setError(err.message)
        } else {
          setError('Не удалось загрузить статус клуба.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    void run()
    return () => {
      isMounted = false
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate(routes.login)
  }

  if (loading && !clubStatus) {
    return <LoadingScreen />
  }

  const hasApprovedClub = Boolean(clubStatus?.has_approved_club)

  return (
    <div className="club-page">
      <DashboardHeader
        firstName={person?.first_name || 'Руководитель'}
        onLogout={() => void handleLogout()}
      />

      <div className="club-container" style={{ paddingBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="club-role-pill">CRM Клуба</span>
            <span className="muted-hint" style={{ fontSize: '0.88rem' }}>
              Рабочее пространство владельцев и администраторов клуба
            </span>
          </div>
          <button
            type="button"
            className="ghost-button"
            onClick={() => navigate(routes.profile)}
          >
            ← В личный кабинет
          </button>
        </div>

        {error && (
          <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
            ⚠️ {error}
          </div>
        )}
      </div>

      {hasApprovedClub ? (
        <ClubDashboardView onReloadContext={loadStatus} />
      ) : (
        <div className="club-container">
          {person ? (
            <ClubApplicationSection
              person={{
                name: person.name,
                first_name: person.first_name || '',
                last_name: person.last_name || '',
                date_of_birth: null,
                phone: null,
                city: null,
                photo: person.photo || null,
                onboarding_status: person.onboarding_status || 'Completed',
              }}
              clubStatus={clubStatus || undefined}
              onReloadContext={loadStatus}
            />
          ) : (
            <div className="cabinet-card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p>Для доступа к CRM клуба необходимо войти в аккаунт.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
