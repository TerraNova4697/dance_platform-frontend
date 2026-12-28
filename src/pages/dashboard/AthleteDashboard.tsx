import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDashboardQueries } from '../../hooks/dashboard/useDashboardQueries'
import { useAuth } from '../../hooks/useAuth'
import { getGreeting } from '../../utils/date'
import { DashboardHeader } from './components/DashboardHeader'
import { UpcomingEventsSection } from './components/EventWidgets'
import { ImportantNotification, NextActivityCard, SchedulePreview } from './components/PersonalWidgets'
import { DiscoveryCtas } from './components/DiscoveryCtas'
import { ScrollProgressBar } from '../../components/ui/ScrollProgressBar'
import { RevealOnScroll } from '../../components/ui/RevealOnScroll'
import './dashboard.css'

export function AthleteDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const queries = useDashboardQueries(user ?? '')
  const firstName = queries.profile.data?.firstName ?? user?.split('@')[0] ?? 'Танцор'

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="dashboard-page">
      <ScrollProgressBar />
      <DashboardHeader
        firstName={firstName}
        avatarUrl={queries.profile.data?.avatarUrl}
        hasHostRole={queries.profile.data?.hasHostRole}
        onLogout={() => void handleLogout()}
        isLoggingOut={isLoggingOut}
      />
      <main className="dashboard-main">
        <RevealOnScroll>
          <section className="greeting-section">
            <p>{getGreeting()}, {firstName} <span aria-hidden="true">👋</span></p>
            <h1>Вот что у вас запланировано.</h1>
          </section>
        </RevealOnScroll>
        <ImportantNotification query={queries.notifications} />
        <RevealOnScroll delayMs={60}>
          <NextActivityCard query={queries.nextActivity} />
        </RevealOnScroll>
        <RevealOnScroll delayMs={110}>
          <SchedulePreview query={queries.schedule} />
        </RevealOnScroll>
        <RevealOnScroll delayMs={150}>
          <UpcomingEventsSection query={queries.upcomingEvents} />
        </RevealOnScroll>
        <RevealOnScroll delayMs={180}>
          <DiscoveryCtas query={queries.nearbySummary} />
        </RevealOnScroll>
      </main>
    </div>
  )
}
