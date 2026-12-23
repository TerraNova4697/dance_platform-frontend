import { useState, useEffect, useCallback, useMemo, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FrappeApiError } from '../../api/frappe'
import {
  getClubCabinetData,
  getClubTournamentDetails,
  getClubTournaments,
  updateClubProfile,
  respondClubMemberRequest,
  invitePersonToClub,
  searchPeopleForClubInvite,
  type ClubCabinetData,
  type ClubMemberItem,
  type ClubTournamentListItem,
  type SearchCandidateItem,
  type TournamentDraftPayload,
  type VenueItem,
} from '../../api/clubCabinet'
import { TournamentImportModal } from './TournamentImportModal'
import { ClubTournamentBuilderModal } from './ClubTournamentBuilderModal'
import { uploadProfilePhoto } from '../../api/onboarding'
import { CitySelectInput } from '../../components/CitySelectInput'
import { CountryPhoneInput } from '../../components/CountryPhoneInput'
import { LoadingScreen } from '../../components/LoadingScreen'
import { routes } from '../../routes'
import { formatDateTime } from '../../utils/date'
import './club.css'

type ClubTab = 'requests' | 'members' | 'tournaments' | 'activity' | 'settings'
type MemberRoleFilter = 'all' | 'athlete' | 'trainer' | 'admin'

type ClubDashboardViewProps = {
  clubId?: string
  embedded?: boolean
  onReloadContext?: () => Promise<void>
}

export function ClubDashboardView({
  clubId,
  embedded = false,
  onReloadContext,
}: ClubDashboardViewProps) {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<ClubCabinetData | null>(null)
  const [activeTab, setActiveTab] = useState<ClubTab>('requests')
  const [apiError, setApiError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null)

  // Members tab filter & search
  const [memberRoleFilter, setMemberRoleFilter] = useState<MemberRoleFilter>('all')
  const [memberSearchQuery, setMemberSearchQuery] = useState('')

  // Search & Invite state
  const [inviteRole, setInviteRole] = useState<'Athlete' | 'Trainer' | 'Administrator'>('Athlete')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchingCandidates, setSearchingCandidates] = useState(false)
  const [candidateResults, setCandidateResults] = useState<SearchCandidateItem[]>([])
  const [invitingPersonId, setInvitingPersonId] = useState<string | null>(null)

  // Settings form state
  const [settingsTitle, setSettingsTitle] = useState('')

  // Club Tournaments & Builder state
  const [tournamentsList, setTournamentsList] = useState<ClubTournamentListItem[]>([])
  const [venues, setVenues] = useState<VenueItem[]>([])
  const [loadingTournaments, setLoadingTournaments] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [builderState, setBuilderState] = useState<{
    initialDraft: TournamentDraftPayload
    eventId?: string
    warnings: string[]
    isImported: boolean
  } | null>(null)
  const [settingsLegalName, setSettingsLegalName] = useState('')
  const [settingsBin, setSettingsBin] = useState('')
  const [settingsCity, setSettingsCity] = useState('')
  const [settingsAddress, setSettingsAddress] = useState('')
  const [settingsPhone, setSettingsPhone] = useState('')
  const [settingsEmail, setSettingsEmail] = useState('')
  const [settingsWebsite, setSettingsWebsite] = useState('')
  const [settingsDescription, setSettingsDescription] = useState('')
  const [settingsLogo, setSettingsLogo] = useState('')
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)

  const loadData = useCallback(
    async (targetId?: string) => {
      try {
        const res = await getClubCabinetData(targetId || clubId)
        setData(res)
        setApiError(null)

        if (res.club) {
          setSettingsTitle(res.club.title || res.club.club_name || '')
          setSettingsLegalName(res.club.legal_name || '')
          setSettingsBin(res.club.registration_number || '')
          setSettingsCity(res.club.city || '')
          setSettingsAddress(res.club.address || '')
          setSettingsPhone(res.club.phone || '')
          setSettingsEmail(res.club.email || '')
          setSettingsWebsite(res.club.website || '')
          setSettingsDescription(res.club.description || '')
          setSettingsLogo(res.club.logo || '')
        }
      } catch (err: unknown) {
        if (err instanceof FrappeApiError) {
          setApiError(err.message)
        } else {
          setApiError('Не удалось загрузить данные кабинета клуба.')
        }
      } finally {
        setLoading(false)
      }
    },
    [clubId]
  )

  useEffect(() => {
    let isMounted = true
    const run = async () => {
      try {
        const res = await getClubCabinetData(clubId)
        if (!isMounted) return
        setData(res)
        setApiError(null)

        if (res.club) {
          setSettingsTitle(res.club.title || res.club.club_name || '')
          setSettingsLegalName(res.club.legal_name || '')
          setSettingsBin(res.club.registration_number || '')
          setSettingsCity(res.club.city || '')
          setSettingsAddress(res.club.address || '')
          setSettingsPhone(res.club.phone || '')
          setSettingsEmail(res.club.email || '')
          setSettingsWebsite(res.club.website || '')
          setSettingsDescription(res.club.description || '')
          setSettingsLogo(res.club.logo || '')
        }
      } catch (err: unknown) {
        if (!isMounted) return
        if (err instanceof FrappeApiError) {
          setApiError(err.message)
        } else {
          setApiError('Не удалось загрузить данные кабинета клуба.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    void run()
    return () => {
      isMounted = false
    }
  }, [clubId])

  // Candidate debounced search for invite
  useEffect(() => {
    const clubName = data?.club?.name
    if (!clubName || searchQuery.trim().length < 2) return

    let isMounted = true
    const timer = setTimeout(async () => {
      setSearchingCandidates(true)
      try {
        const res = await searchPeopleForClubInvite(
          clubName,
          searchQuery.trim(),
          inviteRole === 'Trainer' ? 'Trainer' : 'Athlete'
        )
        if (isMounted) setCandidateResults(res.results || [])
      } catch {
        if (isMounted) setCandidateResults([])
      } finally {
        if (isMounted) setSearchingCandidates(false)
      }
    }, 300)

    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [data?.club?.name, searchQuery, inviteRole])

  const loadTournaments = useCallback(async (targetClubId: string) => {
    setLoadingTournaments(true)
    try {
      const res = await getClubTournaments(targetClubId)
      setTournamentsList(res.tournaments || [])
      setVenues(res.venues || [])
    } catch {
      // keep existing
    } finally {
      setLoadingTournaments(false)
    }
  }, [])

  useEffect(() => {
    const targetClubId = data?.club?.name
    if (!targetClubId || activeTab !== 'tournaments') return
    let isMounted = true
    const run = async () => {
      try {
        const res = await getClubTournaments(targetClubId)
        if (!isMounted) return
        setTournamentsList(res.tournaments || [])
        setVenues(res.venues || [])
      } catch {
        // keep existing
      } finally {
        if (isMounted) setLoadingTournaments(false)
      }
    }
    void run()
    return () => {
      isMounted = false
    }
  }, [data?.club?.name, activeTab])

  function openEmptyTournamentBuilder() {
    const todayStr = new Date().toISOString().slice(0, 10)
    setBuilderState({
      initialDraft: {
        title: '',
        subtitle: '',
        federation: '',
        city: data?.club?.city || 'Астана',
        country: data?.club?.country || 'KZ',
        venue: '',
        start_date: todayStr,
        end_date: todayStr,
        early_bird_deadline: '',
        currency: 'KZT',
        allow_solo: true,
        allow_couple: true,
        allow_team: false,
        organizer_contacts: data?.club?.phone
          ? [{ full_name: data.club.title || data.club.club_name, role: 'Organizer', email: data.club.email || '', phone: data.club.phone }]
          : [],
        partners: [],
        age_groups: [],
        fee_tiers: [],
        categories: [],
        tickets: [],
      },
      warnings: [],
      isImported: false,
    })
  }

  async function handleEditTournament(eventId: string) {
    if (!data?.club?.name) return
    setActionProcessingId(eventId)
    setApiError(null)
    try {
      const res = await getClubTournamentDetails(data.club.name, eventId)
      setBuilderState({
        initialDraft: res.draft,
        eventId: res.event_id,
        warnings: [],
        isImported: false,
      })
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setApiError(err.message)
      else setApiError('Не удалось загрузить данные соревнования.')
    } finally {
      setActionProcessingId(null)
    }
  }

  // Member moderation handler (Approve / Reject / Remove / Cancel Invite)
  async function handleMemberAction(
    membershipId: string,
    action: 'approve' | 'reject' | 'cancel_invite' | 'remove',
    confirmMsg?: string
  ) {
    if (confirmMsg && !window.confirm(confirmMsg)) {
      return
    }

    setActionProcessingId(membershipId)
    setApiError(null)
    setSuccessMessage(null)

    try {
      const res = await respondClubMemberRequest(membershipId, action)
      setSuccessMessage(res.message)
      await loadData()
      if (onReloadContext) void onReloadContext()
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) {
        setApiError(err.message)
      } else {
        setApiError('Ошибка при обработке запроса.')
      }
    } finally {
      setActionProcessingId(null)
    }
  }

  // Invite candidate handler
  async function handleInvitePerson(personId: string) {
    if (!data?.club?.name) return
    setInvitingPersonId(personId)
    setApiError(null)
    setSuccessMessage(null)

    try {
      const res = await invitePersonToClub(data.club.name, personId, inviteRole)
      setSuccessMessage(res.message)
      setSearchQuery('')
      setCandidateResults([])
      await loadData()
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) {
        setApiError(err.message)
      } else {
        setApiError('Не удалось отправить приглашение.')
      }
    } finally {
      setInvitingPersonId(null)
    }
  }

  // Logo upload handler in Settings
  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    setApiError(null)
    try {
      const url = await uploadProfilePhoto(file)
      setSettingsLogo(url)
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setApiError(err.message)
      else setApiError('Не удалось загрузить логотип.')
    } finally {
      setUploadingLogo(false)
    }
  }

  // Save Settings handler
  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!data?.club?.name) return

    setSavingSettings(true)
    setApiError(null)
    setSuccessMessage(null)

    try {
      const res = await updateClubProfile({
        club_id: data.club.name,
        title: settingsTitle.trim(),
        legal_name: settingsLegalName.trim() || undefined,
        registration_number: settingsBin.trim() || undefined,
        city: settingsCity.trim(),
        address: settingsAddress.trim() || undefined,
        phone: settingsPhone.trim(),
        email: settingsEmail.trim() || undefined,
        website: settingsWebsite.trim() || undefined,
        description: settingsDescription.trim() || undefined,
        logo: settingsLogo || undefined,
      })
      setSuccessMessage(res.message)
      await loadData()
      if (onReloadContext) void onReloadContext()
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) {
        setApiError(err.message)
      } else {
        setApiError('Не удалось обновить настройки клуба.')
      }
    } finally {
      setSavingSettings(false)
    }
  }

  // Filtered members list
  const filteredMembers = useMemo(() => {
    const athletes = data?.members?.athletes || []
    const trainers = data?.members?.trainers || []
    const admins = data?.members?.admins || []
    const allList: (ClubMemberItem & { category: 'Athlete' | 'Trainer' | 'Admin' })[] = [
      ...athletes.map((m) => ({ ...m, category: 'Athlete' as const })),
      ...trainers.map((m) => ({ ...m, category: 'Trainer' as const })),
      ...admins.map((m) => ({ ...m, category: 'Admin' as const })),
    ]

    return allList.filter((m) => {
      // Role filter
      if (memberRoleFilter === 'athlete' && m.category !== 'Athlete') return false
      if (memberRoleFilter === 'trainer' && m.category !== 'Trainer') return false
      if (memberRoleFilter === 'admin' && m.category !== 'Admin') return false

      // Search query
      if (memberSearchQuery.trim()) {
        const q = memberSearchQuery.toLowerCase()
        const matchName = (m.full_name || '').toLowerCase().includes(q)
        const matchPhone = (m.phone || '').toLowerCase().includes(q)
        const matchCity = (m.city || '').toLowerCase().includes(q)
        if (!matchName && !matchPhone && !matchCity) return false
      }

      return true
    })
  }, [data?.members?.athletes, data?.members?.trainers, data?.members?.admins, memberRoleFilter, memberSearchQuery])

  if (loading && !data) {
    return <LoadingScreen />
  }

  const club = data?.club
  const stats = data?.stats || {
    active_athletes_count: 0,
    active_trainers_count: 0,
    pending_requests_count: 0,
    upcoming_entries_count: 0,
  }

  return (
    <div className={`club-page ${embedded ? 'embedded' : ''}`}>
      <div className={`club-container ${embedded ? 'embedded' : ''}`}>
        {/* Hero Card */}
        <section className="club-hero-card">
          <div className="club-hero-left">
            <div className="club-logo-avatar">
              {club?.logo ? (
                <img
                  src={club.logo}
                  alt={club.title || club.club_name}
                  style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                />
              ) : (
                <span>🏛️</span>
              )}
            </div>
            <div>
              <div className="club-hero-title-row">
                <h1>{club?.title || club?.club_name || 'Танцевальный клуб'}</h1>
                <span className="club-verified-pill">Одобрен платформой ✓</span>
                <span className="club-role-pill">
                  {data?.my_role === 'Owner' ? 'Владелец клуба' : 'Администратор'}
                </span>
              </div>
              <div className="club-hero-meta">
                <span>📍 {club?.city || 'Город не указан'}{club?.address ? `, ${club.address}` : ''}</span>
                <span>📞 {club?.phone || 'Телефон не указан'}</span>
                {club?.email && <span>✉️ {club.email}</span>}
                {club?.website && (
                  <a
                    href={club.website.startsWith('http') ? club.website : `https://${club.website}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--brand-accent)' }}
                  >
                    🌐 Сайт / Instagram
                  </a>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            {embedded && (
              <button
                type="button"
                className="secondary-button"
                style={{ padding: '0.5rem 1rem', fontSize: '0.88rem' }}
                onClick={() => navigate(routes.club)}
              >
                Открыть CRM Клуба ↗
              </button>
            )}

            {/* Club Switcher if multiple managed clubs */}
            {data?.managed_clubs && data.managed_clubs.length > 1 && (
              <div>
                <label className="field-label" style={{ fontSize: '0.8rem', marginBottom: '0.3rem' }}>
                  Переключить клуб:
                </label>
                <select
                  className="text-input"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.88rem' }}
                  value={club?.name}
                  onChange={(e) => void loadData(e.target.value)}
                >
                  {data.managed_clubs.map((mc) => (
                    <option key={mc.club_id} value={mc.club_id}>
                      {mc.club_id} ({mc.role === 'Owner' ? 'Владелец' : 'Администратор'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </section>

        {/* Success & Error Banners */}
        {successMessage && (
          <div className="cabinet-success-banner" role="status" style={{ marginBottom: '1.25rem' }}>
            ✓ {successMessage}
            <button type="button" onClick={() => setSuccessMessage(null)}>
              ×
            </button>
          </div>
        )}
        {apiError && (
          <div className="form-error" role="alert" style={{ marginBottom: '1.25rem' }}>
            ⚠️ {apiError}
            <button type="button" onClick={() => setApiError(null)}>
              ×
            </button>
          </div>
        )}

        {/* 4 KPI Cards */}
        <section className="club-stats-grid">
          <div className="club-stat-card" onClick={() => { setActiveTab('members'); setMemberRoleFilter('athlete') }} style={{ cursor: 'pointer' }}>
            <div className="club-stat-top">
              <span className="club-stat-label">Спортсмены клуба</span>
              <span className="club-stat-icon">👟</span>
            </div>
            <span className="club-stat-value">{stats.active_athletes_count}</span>
          </div>

          <div className="club-stat-card" onClick={() => { setActiveTab('members'); setMemberRoleFilter('trainer') }} style={{ cursor: 'pointer' }}>
            <div className="club-stat-top">
              <span className="club-stat-label">Тренерский состав</span>
              <span className="club-stat-icon">🎓</span>
            </div>
            <span className="club-stat-value">{stats.active_trainers_count}</span>
          </div>

          <div className="club-stat-card" onClick={() => setActiveTab('requests')} style={{ cursor: 'pointer' }}>
            <div className="club-stat-top">
              <span className="club-stat-label">Входящие заявки</span>
              <span className="club-stat-icon">📩</span>
            </div>
            <span className="club-stat-value" style={{ color: stats.pending_requests_count > 0 ? '#fcd34d' : undefined }}>
              {stats.pending_requests_count}
            </span>
          </div>

          <div className="club-stat-card" onClick={() => setActiveTab('activity')} style={{ cursor: 'pointer' }}>
            <div className="club-stat-top">
              <span className="club-stat-label">Турнирные заявки</span>
              <span className="club-stat-icon">🏆</span>
            </div>
            <span className="club-stat-value">{stats.upcoming_entries_count}</span>
          </div>
        </section>

        {/* Subtabs bar */}
        <div className="club-tabs-bar" role="tablist">
          <button
            type="button"
            className={`club-tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            📩 Заявки и приглашения
            {stats.pending_requests_count > 0 && (
              <span className="club-tab-count urgent">{stats.pending_requests_count}</span>
            )}
          </button>
          <button
            type="button"
            className={`club-tab-btn ${activeTab === 'members' ? 'active' : ''}`}
            onClick={() => setActiveTab('members')}
          >
            👥 Состав клуба
            <span className="club-tab-count">
              {stats.active_athletes_count + stats.active_trainers_count}
            </span>
          </button>
          <button
            type="button"
            className={`club-tab-btn ${activeTab === 'tournaments' ? 'active' : ''}`}
            onClick={() => setActiveTab('tournaments')}
          >
            🏆 Мои соревнования
          </button>
          <button
            type="button"
            className={`club-tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
            onClick={() => setActiveTab('activity')}
          >
            📊 Заявки спортсменов
            {stats.upcoming_entries_count > 0 && (
              <span className="club-tab-count">{stats.upcoming_entries_count}</span>
            )}
          </button>
          <button
            type="button"
            className={`club-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ Настройки клуба
          </button>
        </div>

        {/* TAB 1: Requests & Invites */}
        {activeTab === 'requests' && (
          <div>
            {/* Search and invite card */}
            <div className="club-invite-section">
              <div className="club-invite-header">
                <div>
                  <h3 style={{ margin: 0 }}>Пригласить участника в клуб</h3>
                  <p className="muted-hint" style={{ margin: '0.2rem 0 0 0' }}>
                    Найдите спортсмена, тренера или администратора по имени, фамилии или телефону
                  </p>
                </div>
                <div className="club-invite-controls">
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className={`secondary-button ${inviteRole === 'Athlete' ? 'active-filter' : ''}`}
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.85rem',
                        background: inviteRole === 'Athlete' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                        borderColor: inviteRole === 'Athlete' ? 'var(--brand-accent)' : undefined,
                      }}
                      onClick={() => setInviteRole('Athlete')}
                    >
                      Спортсмен
                    </button>
                    <button
                      type="button"
                      className={`secondary-button ${inviteRole === 'Trainer' ? 'active-filter' : ''}`}
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.85rem',
                        background: inviteRole === 'Trainer' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                        borderColor: inviteRole === 'Trainer' ? 'var(--brand-accent)' : undefined,
                      }}
                      onClick={() => setInviteRole('Trainer')}
                    >
                      Тренер
                    </button>
                    <button
                      type="button"
                      className={`secondary-button ${inviteRole === 'Administrator' ? 'active-filter' : ''}`}
                      style={{
                        padding: '0.4rem 0.8rem',
                        fontSize: '0.85rem',
                        background: inviteRole === 'Administrator' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                        borderColor: inviteRole === 'Administrator' ? 'var(--brand-accent)' : undefined,
                      }}
                      onClick={() => setInviteRole('Administrator')}
                    >
                      Администратор
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="text-input"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value
                    setSearchQuery(val)
                    if (val.trim().length < 2) {
                      setCandidateResults([])
                    }
                  }}
                  placeholder="Введите имя, фамилию или номер телефона для поиска..."
                />
                {searchingCandidates && (
                  <span
                    style={{
                      position: 'absolute',
                      right: '1rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '0.85rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Поиск...
                  </span>
                )}
              </div>

              {candidateResults.length > 0 && (
                <div className="club-candidate-list">
                  {candidateResults.map((candidate) => (
                    <div key={candidate.person_id} className="club-candidate-item">
                      <div className="club-member-cell">
                        <div className="club-member-avatar">
                          {candidate.photo ? (
                            <img
                              src={candidate.photo}
                              alt={candidate.full_name}
                              style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                            />
                          ) : (
                            candidate.full_name.charAt(0) || '👤'
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{candidate.full_name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {candidate.city ? `${candidate.city} • ` : ''}
                            {candidate.phone || 'Без телефона'}
                            {candidate.info ? ` • ${candidate.info}` : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="primary-button"
                        style={{ padding: '0.35rem 0.85rem', fontSize: '0.85rem' }}
                        disabled={invitingPersonId === candidate.person_id}
                        onClick={() => void handleInvitePerson(candidate.person_id)}
                      >
                        {invitingPersonId === candidate.person_id ? 'Отправка...' : '+ Пригласить'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Incoming Requests Section */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                Входящие заявки на вступление в клуб
                {stats.pending_requests_count > 0 && (
                  <span className="club-tab-count urgent">{stats.pending_requests_count}</span>
                )}
              </h3>

              {data?.pending_requests && data.pending_requests.length > 0 ? (
                <div className="club-table-container">
                  <table className="club-data-table">
                    <thead>
                      <tr>
                        <th>Кандидат</th>
                        <th>Желаемая роль</th>
                        <th>Город и телефон</th>
                        <th>Спорт. класс / Опыт</th>
                        <th>Дата заявки</th>
                        <th style={{ textAlign: 'right' }}>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pending_requests.map((req) => (
                        <tr key={req.membership_id}>
                          <td>
                            <div className="club-member-cell">
                              <div className="club-member-avatar">
                                {req.photo ? (
                                  <img
                                    src={req.photo}
                                    alt={req.full_name}
                                    style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                                  />
                                ) : (
                                  req.full_name.charAt(0) || '👤'
                                )}
                              </div>
                              <span style={{ fontWeight: 600 }}>{req.full_name}</span>
                            </div>
                          </td>
                          <td>
                            <span className="club-role-pill">
                              {req.membership_type === 'Trainer'
                                ? 'Тренер'
                                : req.membership_type === 'Administrator'
                                ? 'Администратор'
                                : 'Спортсмен'}
                            </span>
                          </td>
                          <td>
                            <div>{req.city || '—'}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{req.phone || '—'}</div>
                          </td>
                          <td>
                            {req.membership_type === 'Athlete' ? (
                              <span>St: {req.standard_class} / La: {req.latin_class}</span>
                            ) : req.qualification !== '—' ? (
                              <span>{req.qualification}</span>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                            {req.creation ? formatDateTime(req.creation) : 'Недавно'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                className="primary-button"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                                disabled={actionProcessingId === req.membership_id}
                                onClick={() => void handleMemberAction(req.membership_id, 'approve')}
                              >
                                {actionProcessingId === req.membership_id ? '...' : '✓ Принять'}
                              </button>
                              <button
                                type="button"
                                className="secondary-button"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', color: '#f87171' }}
                                disabled={actionProcessingId === req.membership_id}
                                onClick={() => void handleMemberAction(req.membership_id, 'reject')}
                              >
                                {actionProcessingId === req.membership_id ? '...' : '✕ Отклонить'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-lg, 18px)',
                    padding: '2.5rem 1.5rem',
                    textAlign: 'center',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '1rem' }}>🎉 Новых входящих заявок пока нет.</p>
                  <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.85rem' }}>
                    Спортсмены и тренеры могут подавать заявки на вступление со своих страниц в Личном кабинете.
                  </p>
                </div>
              )}
            </div>

            {/* Outgoing Invites Section */}
            {data?.outgoing_invites && data.outgoing_invites.length > 0 && (
              <div>
                <h3 style={{ marginBottom: '0.75rem' }}>Отправленные приглашения клуба</h3>
                <div className="club-table-container">
                  <table className="club-data-table">
                    <thead>
                      <tr>
                        <th>Пользователь</th>
                        <th>Роль</th>
                        <th>Телефон</th>
                        <th>Дата отправки</th>
                        <th style={{ textAlign: 'right' }}>Действие</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.outgoing_invites.map((inv) => (
                        <tr key={inv.membership_id}>
                          <td>
                            <div className="club-member-cell">
                              <div className="club-member-avatar">
                                {inv.photo ? (
                                  <img
                                    src={inv.photo}
                                    alt={inv.full_name}
                                    style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                                  />
                                ) : (
                                  inv.full_name.charAt(0) || '👤'
                                )}
                              </div>
                              <span style={{ fontWeight: 600 }}>{inv.full_name}</span>
                            </div>
                          </td>
                          <td>
                            <span className="club-role-pill">
                              {inv.membership_type === 'Trainer'
                                ? 'Тренер'
                                : inv.membership_type === 'Administrator'
                                ? 'Администратор'
                                : 'Спортсмен'}
                            </span>
                          </td>
                          <td>{inv.phone || '—'}</td>
                          <td style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                            {inv.creation ? formatDateTime(inv.creation) : 'Недавно'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="secondary-button"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                              disabled={actionProcessingId === inv.membership_id}
                              onClick={() => void handleMemberAction(inv.membership_id, 'cancel_invite')}
                            >
                              {actionProcessingId === inv.membership_id ? '...' : 'Отозвать'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Club Members */}
        {activeTab === 'members' && (
          <div>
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
              {/* Role filter buttons */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`secondary-button ${memberRoleFilter === 'all' ? 'active-filter' : ''}`}
                  style={{
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.88rem',
                    background: memberRoleFilter === 'all' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                    borderColor: memberRoleFilter === 'all' ? 'var(--brand-accent)' : undefined,
                  }}
                  onClick={() => setMemberRoleFilter('all')}
                >
                  Все ({stats.active_athletes_count + stats.active_trainers_count + (data?.members?.admins?.length || 0)})
                </button>
                <button
                  type="button"
                  className={`secondary-button ${memberRoleFilter === 'athlete' ? 'active-filter' : ''}`}
                  style={{
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.88rem',
                    background: memberRoleFilter === 'athlete' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                    borderColor: memberRoleFilter === 'athlete' ? 'var(--brand-accent)' : undefined,
                  }}
                  onClick={() => setMemberRoleFilter('athlete')}
                >
                  Спортсмены ({stats.active_athletes_count})
                </button>
                <button
                  type="button"
                  className={`secondary-button ${memberRoleFilter === 'trainer' ? 'active-filter' : ''}`}
                  style={{
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.88rem',
                    background: memberRoleFilter === 'trainer' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                    borderColor: memberRoleFilter === 'trainer' ? 'var(--brand-accent)' : undefined,
                  }}
                  onClick={() => setMemberRoleFilter('trainer')}
                >
                  Тренеры ({stats.active_trainers_count})
                </button>
                <button
                  type="button"
                  className={`secondary-button ${memberRoleFilter === 'admin' ? 'active-filter' : ''}`}
                  style={{
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.88rem',
                    background: memberRoleFilter === 'admin' ? 'rgba(212, 175, 140, 0.2)' : undefined,
                    borderColor: memberRoleFilter === 'admin' ? 'var(--brand-accent)' : undefined,
                  }}
                  onClick={() => setMemberRoleFilter('admin')}
                >
                  Администрация ({data?.members?.admins?.length || 0})
                </button>
              </div>

              {/* Search in members */}
              <div style={{ minWidth: '220px' }}>
                <input
                  type="text"
                  className="text-input"
                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.88rem' }}
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  placeholder="Поиск по составу..."
                />
              </div>
            </div>

            {filteredMembers.length > 0 ? (
              <div className="club-table-container">
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Участник</th>
                      <th>Роль</th>
                      <th>Город и контакты</th>
                      <th>Спорт. класс / Квалификация</th>
                      <th>В клубе с</th>
                      <th style={{ textAlign: 'right' }}>Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((member) => (
                      <tr key={member.membership_id}>
                        <td>
                          <div className="club-member-cell">
                            <div className="club-member-avatar">
                              {member.photo ? (
                                <img
                                  src={member.photo}
                                  alt={member.full_name}
                                  style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                                />
                              ) : (
                                member.full_name.charAt(0) || '👤'
                              )}
                            </div>
                            <span style={{ fontWeight: 600 }}>{member.full_name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="club-role-pill">
                            {member.membership_type === 'Owner'
                              ? 'Владелец'
                              : member.membership_type === 'Administrator'
                              ? 'Администратор'
                              : member.membership_type === 'Trainer'
                              ? 'Тренер'
                              : 'Спортсмен'}
                          </span>
                        </td>
                        <td>
                          <div>{member.city || '—'}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{member.phone || '—'}</div>
                        </td>
                        <td>
                          {member.category === 'Athlete' ? (
                            <span>St: {member.standard_class} / La: {member.latin_class}</span>
                          ) : member.qualification !== '—' ? (
                            <span>{member.qualification}</span>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          {member.joined_at ? formatDateTime(member.joined_at) : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {member.membership_type !== 'Owner' && (
                            <button
                              type="button"
                              className="secondary-button"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', color: '#f87171' }}
                              disabled={actionProcessingId === member.membership_id}
                              onClick={() =>
                                void handleMemberAction(
                                  member.membership_id,
                                  'remove',
                                  `Исключить ${member.full_name} из состава клуба?`
                                )
                              }
                            >
                              {actionProcessingId === member.membership_id ? '...' : 'Исключить'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg, 18px)',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <p style={{ margin: 0, fontSize: '1rem' }}>Участников не найдено.</p>
                <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.85rem' }}>
                  Пригласите спортсменов и тренеров через вкладку «Заявки и приглашения».
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Tournament Activity */}
        {activeTab === 'activity' && (
          <div>
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ margin: '0 0 0.5rem 0' }}>Участие спортсменов клуба в турнирах и сборах</h3>
              <p className="muted-hint" style={{ margin: 0 }}>
                История и актуальные заявки спортсменов клуба на спортивные соревнования и тренировочные лагеря
              </p>
            </div>

            {data?.tournament_activity && data.tournament_activity.length > 0 ? (
              <div className="club-table-container">
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Турнир / Мероприятие</th>
                      <th>Спортсмен</th>
                      <th>Город</th>
                      <th>Дата события</th>
                      <th>Статус заявки</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.tournament_activity.map((act) => (
                      <tr key={act.registration_id}>
                        <td style={{ fontWeight: 600 }}>{act.event_title}</td>
                        <td>{act.athlete_name}</td>
                        <td>{act.city || '—'}</td>
                        <td style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          {act.event_date ? formatDateTime(act.event_date) : '—'}
                        </td>
                        <td>
                          <span
                            className="club-verified-pill"
                            style={{
                              background:
                                act.status === 'Confirmed'
                                  ? 'rgba(16, 185, 129, 0.14)'
                                  : 'rgba(212, 175, 140, 0.14)',
                              color:
                                act.status === 'Confirmed' ? '#6ee7b7' : 'var(--brand-accent)',
                            }}
                          >
                            {act.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg, 18px)',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <p style={{ margin: 0, fontSize: '1rem' }}>Пока нет турнирных регистраций спортсменов клуба.</p>
                <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.85rem' }}>
                  Когда ваши танцоры будут регистрироваться на турниры платформы, они отобразятся здесь.
                </p>
              </div>
            )}

            {/* Link to Host Organization banner */}
            <div className="club-host-link-banner">
              <div>
                <h4>Организация собственных турниров и мастер-классов</h4>
                <p>
                  Хотите проводить спортивные события от лица клуба, формировать сетку участников и продавать билеты?
                </p>
              </div>
              <div>
                {data?.linked_host_organization?.exists ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => navigate(routes.host)}
                  >
                    🎭 Открыть Host Dashboard ({data.linked_host_organization.display_name})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => navigate(routes.profile)}
                  >
                    Подать заявку Организатора (Физ. лицо)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Club Settings */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="trainer-form">
            <div className="cabinet-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ margin: '0 0 1.25rem 0' }}>Паспорт и реквизиты клуба</h3>

              {/* Logo upload */}
              <div className="profile-photo-section" style={{ marginBottom: '1.25rem' }}>
                <div className="club-logo-avatar">
                  {settingsLogo ? (
                    <img
                      src={settingsLogo}
                      alt="Логотип клуба"
                      style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                    />
                  ) : (
                    <span>🏛️</span>
                  )}
                </div>
                <div className="profile-photo-actions">
                  <label className="secondary-button" style={{ cursor: 'pointer' }}>
                    {uploadingLogo ? 'Загрузка...' : settingsLogo ? 'Изменить логотип' : 'Загрузить логотип'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <span className="muted-hint">Рекомендуется логотип в формате PNG или JPG до 5 МБ.</span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: '1 1 300px' }}>
                  <label htmlFor="settings-club-name" className="field-label">
                    Название клуба <span className="required-star">*</span>
                  </label>
                  <input
                    id="settings-club-name"
                    type="text"
                    className="text-input"
                    value={settingsTitle}
                    onChange={(e) => setSettingsTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 300px' }}>
                  <label htmlFor="settings-legal-name" className="field-label">
                    Юридическое наименование
                  </label>
                  <input
                    id="settings-legal-name"
                    type="text"
                    className="text-input"
                    value={settingsLegalName}
                    onChange={(e) => setSettingsLegalName(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <label htmlFor="settings-bin" className="field-label">
                    БИН / ИИН
                  </label>
                  <input
                    id="settings-bin"
                    type="text"
                    className="text-input"
                    value={settingsBin}
                    onChange={(e) => setSettingsBin(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <CitySelectInput city={settingsCity} onCityChange={setSettingsCity} cityLabel="Город *" />
                </div>
                <div className="form-group" style={{ flex: '1 1 280px' }}>
                  <label htmlFor="settings-address" className="field-label">
                    Адрес зала
                  </label>
                  <input
                    id="settings-address"
                    type="text"
                    className="text-input"
                    value={settingsAddress}
                    onChange={(e) => setSettingsAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: '1 1 240px' }}>
                  <label className="field-label">
                    Контактный телефон <span className="required-star">*</span>
                  </label>
                  <CountryPhoneInput value={settingsPhone} onChange={setSettingsPhone} />
                </div>
                <div className="form-group" style={{ flex: '1 1 240px' }}>
                  <label htmlFor="settings-email" className="field-label">
                    Email клуба
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    className="text-input"
                    value={settingsEmail}
                    onChange={(e) => setSettingsEmail(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 240px' }}>
                  <label htmlFor="settings-website" className="field-label">
                    Сайт / Instagram
                  </label>
                  <input
                    id="settings-website"
                    type="text"
                    className="text-input"
                    value={settingsWebsite}
                    onChange={(e) => setSettingsWebsite(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="settings-desc" className="field-label">
                  Описание клуба
                </label>
                <textarea
                  id="settings-desc"
                  rows={4}
                  className="text-input"
                  value={settingsDescription}
                  onChange={(e) => setSettingsDescription(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className="primary-button" disabled={savingSettings}>
                  {savingSettings ? 'Сохранение...' : 'Сохранить изменения'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB: My Club Tournaments */}
        {activeTab === 'tournaments' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>Соревнования клуба</h3>
                <p className="muted-hint" style={{ margin: '0.25rem 0 0 0' }}>
                  Создавайте турниры с нуля или импортируйте готовое положение из документа (.docx / .pdf / .xlsx)
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowImportModal(true)}
                >
                  📄 Импортировать из документа
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={openEmptyTournamentBuilder}
                >
                  + Создать соревнование
                </button>
              </div>
            </div>

            {loadingTournaments && tournamentsList.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Загрузка соревнований клуба...
              </div>
            ) : tournamentsList.length === 0 ? (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-lg, 18px)',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <p style={{ margin: 0, fontSize: '1.05rem' }}>У вашего клуба пока нет созданных соревнований.</p>
                <p style={{ margin: '0.4rem 0 1.25rem 0', fontSize: '0.88rem' }}>
                  Вы можете загрузить регистрационную форму или регламент турнира, и платформа автоматически заполнит категории, возрасты и тарифы.
                </p>
                <div style={{ display: 'inline-flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button type="button" className="primary-button" onClick={() => setShowImportModal(true)}>
                    📄 Импортировать из документа
                  </button>
                  <button type="button" className="secondary-button" onClick={openEmptyTournamentBuilder}>
                    + Создать вручную
                  </button>
                </div>
              </div>
            ) : (
              <div className="club-tournaments-grid">
                {tournamentsList.map((t) => (
                  <article key={t.event_id} className="club-tournament-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem' }}>{t.title}</h4>
                        {t.subtitle && (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{t.subtitle}</div>
                        )}
                      </div>
                      <span
                        className="club-verified-pill"
                        style={{
                          background: t.publication_status === 'Published' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                          color: t.publication_status === 'Published' ? '#6ee7b7' : '#fcd34d',
                          borderColor: t.publication_status === 'Published' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)',
                        }}
                      >
                        {t.publication_status === 'Published' ? 'Опубликован' : 'Черновик'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <span>📅 {t.start_datetime ? formatDateTime(t.start_datetime) : 'Дата не указана'}</span>
                      <span>📍 {t.city || '—'}{t.venue_title ? ` • ${t.venue_title}` : ''}</span>
                      {t.federation && <span>🏛️ Эгида: {t.federation}</span>}
                      {t.early_bird_deadline && <span>⏱️ Early Bird до: {t.early_bird_deadline}</span>}
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.84rem', padding: '0.6rem 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                      <span>Категорий: <strong>{t.categories_count}</strong></span>
                      <span>Билетов: <strong>{t.tickets_count}</strong></span>
                      <span>Заявок: <strong>{t.registrations_count}</strong></span>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                      <button
                        type="button"
                        className="secondary-button"
                        style={{ padding: '0.4rem 0.85rem', fontSize: '0.84rem', flex: 1 }}
                        disabled={actionProcessingId === t.event_id}
                        onClick={() => void handleEditTournament(t.event_id)}
                      >
                        {actionProcessingId === t.event_id ? 'Загрузка...' : '✎ Редактировать'}
                      </button>
                      {t.publication_status === 'Published' && (
                        <button
                          type="button"
                          className="primary-button"
                          style={{ padding: '0.4rem 0.85rem', fontSize: '0.84rem' }}
                          onClick={() => navigate(routes.event(t.event_id))}
                        >
                          Афиша ↗
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Document Import Modal */}
      {showImportModal && club?.name && (
        <TournamentImportModal
          clubId={club.name}
          onClose={() => setShowImportModal(false)}
          onParsed={(draft, warnings) => {
            setShowImportModal(false)
            setBuilderState({
              initialDraft: draft,
              warnings,
              isImported: true,
            })
          }}
        />
      )}

      {/* 5-Step Tournament Builder Modal */}
      {builderState && club?.name && (
        <ClubTournamentBuilderModal
          clubId={club.name}
          venues={venues}
          initialDraft={builderState.initialDraft}
          eventId={builderState.eventId}
          importWarnings={builderState.warnings}
          isImported={builderState.isImported}
          onClose={() => setBuilderState(null)}
          onSaved={async (msg) => {
            setBuilderState(null)
            setSuccessMessage(msg)
            await loadTournaments(club.name)
          }}
        />
      )}
    </div>
  )
}
