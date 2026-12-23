import { useState, useMemo, type ChangeEvent } from 'react'
import { FrappeApiError } from '../../api/frappe'
import {
  saveClubTournament,
  type TournamentAgeGroupItem,
  type TournamentCategoryDraftItem,
  type TournamentDraftPayload,
  type TournamentFeeTierItem,
  type TournamentSectionType,
  type TournamentTicketDraftItem,
  type VenueItem,
} from '../../api/clubCabinet'
import { uploadProfilePhoto } from '../../api/onboarding'
import { CitySelectInput } from '../../components/CitySelectInput'

type BuilderTab = 'basic' | 'ages' | 'fees' | 'categories' | 'tickets'

const WDO_STANDARD_AGES: TournamentAgeGroupItem[] = [
  { group_code: 'Kids-1', title: 'Kids-1 (3-5 лет)', age_from: 3, age_to: 5 },
  { group_code: 'Kids-2', title: 'Kids-2 (6-7 лет)', age_from: 6, age_to: 7 },
  { group_code: 'Juvenals-1', title: 'Juvenals-1 (8-9 лет)', age_from: 8, age_to: 9 },
  { group_code: 'Juvenals-2', title: 'Juvenals-2 (10-11 лет)', age_from: 10, age_to: 11 },
  { group_code: 'Juniors-1', title: 'Juniors-1 (12-13 лет)', age_from: 12, age_to: 13 },
  { group_code: 'Juniors-2', title: 'Juniors-2 (14-15 лет)', age_from: 14, age_to: 15 },
  { group_code: 'Youth-1', title: 'Youth-1 (16-17 лет)', age_from: 16, age_to: 17 },
  { group_code: 'Youth-2', title: 'Youth-2 (18-21 год)', age_from: 18, age_to: 21 },
  { group_code: 'Amateur', title: 'Amateur (16+)', age_from: 16, age_to: 99 },
  { group_code: 'Professional', title: 'Professional (16+)', age_from: 16, age_to: 99 },
  { group_code: 'Senior I', title: 'Senior I (35+)', age_from: 35, age_to: 99 },
  { group_code: 'Senior II', title: 'Senior II (45+)', age_from: 45, age_to: 99 },
]

const SECTION_OPTIONS: TournamentSectionType[] = [
  'Single Dance',
  '2 Dance Challenge',
  '3 Dance Challenge',
  '4 Dance Challenge',
  '5 Dance Challenge',
  'Show Dance',
  'Championship',
  '10 Dance',
]

type ClubTournamentBuilderModalProps = {
  clubId: string
  venues: VenueItem[]
  initialDraft: TournamentDraftPayload
  eventId?: string
  importWarnings?: string[]
  isImported?: boolean
  onClose: () => void
  onSaved: (message: string) => Promise<void>
}

export function ClubTournamentBuilderModal({
  clubId,
  venues,
  initialDraft,
  eventId,
  importWarnings = [],
  isImported = false,
  onClose,
  onSaved,
}: ClubTournamentBuilderModalProps) {
  const [activeTab, setActiveTab] = useState<BuilderTab>('basic')
  const [draft, setDraft] = useState<TournamentDraftPayload>(() => ({
    ...initialDraft,
    organizer_contacts: initialDraft.organizer_contacts || [],
    partners: initialDraft.partners || [],
    age_groups: initialDraft.age_groups || [],
    fee_tiers: initialDraft.fee_tiers || [],
    categories: initialDraft.categories || [],
    tickets: initialDraft.tickets || [],
  }))
  const [catSectionFilter, setCatSectionFilter] = useState<string>('all')
  const [uploadingCover, setUploadingCover] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoBanner, setInfoBanner] = useState<string | null>(
    isImported
      ? `Из документа распознано: ${initialDraft.age_groups?.length || 0} возрастных групп, ${initialDraft.fee_tiers?.length || 0} тарифов, ${initialDraft.categories?.length || 0} категорий, ${initialDraft.tickets?.length || 0} типов билетов.`
      : null
  )

  const filteredCategories = useMemo(() => {
    return (draft.categories || [])
      .map((cat, idx) => ({ cat, idx }))
      .filter(({ cat }) => catSectionFilter === 'all' || cat.section_type === catSectionFilter)
  }, [draft.categories, catSectionFilter])

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingCover(true)
    setError(null)
    try {
      const url = await uploadProfilePhoto(file)
      setDraft((prev) => ({ ...prev, cover: url }))
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setError(err.message)
      else setError('Не удалось загрузить обложку.')
    } finally {
      setUploadingCover(false)
    }
  }

  function applyFeeTiersToCategories() {
    const tierBySection: Record<string, TournamentFeeTierItem> = {}
    for (const ft of draft.fee_tiers) {
      if (ft.section_type && !tierBySection[ft.section_type]) {
        tierBySection[ft.section_type] = ft
      }
    }

    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => {
        const tier =
          tierBySection[cat.section_type] ||
          (cat.section_type === '10 Dance' ? tierBySection['Championship'] : undefined)
        if (!tier) return cat
        const isCouple = cat.participation_type === 'Couple'
        return {
          ...cat,
          fee_tier_code: tier.tier_code,
          pricing_unit: tier.pricing_unit,
          early_bird_price: isCouple ? tier.couple_early_price : tier.solo_early_price,
          regular_price: isCouple ? tier.couple_final_price : tier.solo_final_price,
        }
      }),
    }))
    setInfoBanner('Тарифы из матрицы взносов успешно применены ко всем связанным категориям.')
  }

  async function handleSave(publish: boolean) {
    setError(null)
    if (!draft.title.trim()) {
      setActiveTab('basic')
      setError('Укажите название соревнования.')
      return
    }
    if (!draft.start_date) {
      setActiveTab('basic')
      setError('Укажите дату начала соревнования.')
      return
    }

    setSaving(true)
    try {
      const res = await saveClubTournament(clubId, draft, publish, eventId)
      await onSaved(res.message)
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setError(err.message)
      else setError('Не удалось сохранить соревнование.')
    } finally {
      setSaving(false)
    }
  }

  function addCategoryRow() {
    const newCat: TournamentCategoryDraftItem = {
      section_type: 'Championship',
      program: 'Int. Standard',
      category_title: 'Новая категория',
      age_group_label: 'Open',
      age_from: 6,
      age_to: 99,
      participation_type: 'Couple',
      skill_level_label: 'Open',
      class: '',
      dances_list: 'W, T, Vw, F, Q',
      pricing_unit: 'Per Category',
      early_bird_price: 0,
      regular_price: 0,
      capacity: 40,
    }
    setDraft((prev) => ({ ...prev, categories: [newCat, ...prev.categories] }))
  }

  function addFeeTierRow() {
    const newTier: TournamentFeeTierItem = {
      tier_code: `tier_${Date.now()}`,
      title: 'Новый тариф',
      section_type: 'Championship',
      pricing_unit: 'Per Category',
      solo_early_price: 0,
      solo_final_price: 0,
      couple_early_price: 0,
      couple_final_price: 0,
    }
    setDraft((prev) => ({ ...prev, fee_tiers: [...prev.fee_tiers, newTier] }))
  }

  function addTicketRow() {
    const newTicket: TournamentTicketDraftItem = {
      title: 'Зрительский билет',
      type: 'Standard',
      price: 0,
      includes_food: false,
      capacity: 300,
    }
    setDraft((prev) => ({ ...prev, tickets: [...prev.tickets, newTicket] }))
  }

  return (
    <div className="club-modal-backdrop" role="dialog" aria-modal="true">
      <div className="club-modal-card club-builder-modal">
        {/* Header */}
        <div className="club-modal-header">
          <div>
            <h3 style={{ margin: 0 }}>
              {eventId
                ? `✎ Редактирование турнира: ${draft.title}`
                : isImported
                ? '📄 Проверка импортированного турнира'
                : '🏆 Создание нового соревнования'}
            </h3>
            <p className="muted-hint" style={{ margin: '0.25rem 0 0 0' }}>
              Настройте паспорт турнира, возрастные группы, матрицу взносов, сетку категорий и билеты
            </p>
          </div>
          <button type="button" className="club-modal-close" onClick={onClose} disabled={saving}>
            ×
          </button>
        </div>

        {/* Body */}
        <div className="club-modal-body club-builder-body">
          {infoBanner && (
            <div className="cabinet-success-banner" style={{ marginBottom: '1rem' }}>
              <span>✓ {infoBanner}</span>
              <button type="button" onClick={() => setInfoBanner(null)}>×</button>
            </div>
          )}

          {importWarnings.length > 0 && (
            <div className="club-app-status-banner changes" style={{ marginBottom: '1rem', padding: '0.85rem 1rem' }}>
              <strong style={{ color: '#fcd34d', display: 'block', marginBottom: '0.25rem' }}>
                ⚠️ Обратите внимание перед публикацией:
              </strong>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.86rem' }}>
                {importWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Builder Tabs */}
          <div className="club-tabs-bar" style={{ marginBottom: '1.25rem' }}>
            <button
              type="button"
              className={`club-tab-btn ${activeTab === 'basic' ? 'active' : ''}`}
              onClick={() => setActiveTab('basic')}
            >
              1. Основное и контакты
            </button>
            <button
              type="button"
              className={`club-tab-btn ${activeTab === 'ages' ? 'active' : ''}`}
              onClick={() => setActiveTab('ages')}
            >
              2. Возрасты <span className="club-tab-count">{draft.age_groups.length}</span>
            </button>
            <button
              type="button"
              className={`club-tab-btn ${activeTab === 'fees' ? 'active' : ''}`}
              onClick={() => setActiveTab('fees')}
            >
              3. Тарифы (Entry Fees) <span className="club-tab-count">{draft.fee_tiers.length}</span>
            </button>
            <button
              type="button"
              className={`club-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
              onClick={() => setActiveTab('categories')}
            >
              4. Категории <span className="club-tab-count">{draft.categories.length}</span>
            </button>
            <button
              type="button"
              className={`club-tab-btn ${activeTab === 'tickets' ? 'active' : ''}`}
              onClick={() => setActiveTab('tickets')}
            >
              5. Билеты <span className="club-tab-count">{draft.tickets.length}</span>
            </button>
          </div>

          {/* TAB 1: BASIC INFO & CONTACTS */}
          {activeTab === 'basic' && (
            <div className="trainer-form">
              <div className="form-row">
                <div className="form-group" style={{ flex: '2 1 320px' }}>
                  <label className="field-label">
                    Название соревнования <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="text-input"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="например, WDO GRAND CUP ASTANA 2026"
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 220px' }}>
                  <label className="field-label">Подзаголовок / Титул</label>
                  <input
                    type="text"
                    className="text-input"
                    value={draft.subtitle || ''}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                    placeholder="Open Championship"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: '1 1 160px' }}>
                  <label className="field-label">Федерация / Эгида</label>
                  <input
                    type="text"
                    className="text-input"
                    value={draft.federation || ''}
                    onChange={(e) => setDraft({ ...draft, federation: e.target.value })}
                    placeholder="WDO / WDSF / Открытый"
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 140px' }}>
                  <label className="field-label">Валюта</label>
                  <select
                    className="text-input"
                    value={draft.currency || 'KZT'}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                  >
                    <option value="KZT">KZT (₸)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="RUB">RUB (₽)</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <CitySelectInput
                    city={draft.city || ''}
                    onCityChange={(c) => setDraft({ ...draft, city: c })}
                    cityLabel="Город проведения *"
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 220px' }}>
                  <label className="field-label">Площадка (Venue)</label>
                  <select
                    className="text-input"
                    value={draft.venue || ''}
                    onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                  >
                    <option value="">— Выберите площадку —</option>
                    {venues.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.title} ({v.city})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: '1 1 180px' }}>
                  <label className="field-label">
                    Дата начала <span className="required-star">*</span>
                  </label>
                  <input
                    type="date"
                    className="text-input"
                    value={draft.start_date || ''}
                    onChange={(e) => setDraft({ ...draft, start_date: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 180px' }}>
                  <label className="field-label">Дата окончания</label>
                  <input
                    type="date"
                    className="text-input"
                    value={draft.end_date || draft.start_date || ''}
                    onChange={(e) => setDraft({ ...draft, end_date: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <label className="field-label">Дедлайн Early Bird (включительно)</label>
                  <input
                    type="date"
                    className="text-input"
                    value={draft.early_bird_deadline || ''}
                    onChange={(e) => setDraft({ ...draft, early_bird_deadline: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row" style={{ alignItems: 'center', marginBottom: '1rem' }}>
                <div className="form-group" style={{ flex: '1 1 260px' }}>
                  <label className="field-label">Афиша / Обложка</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <label className="secondary-button" style={{ cursor: 'pointer', padding: '0.45rem 0.9rem' }}>
                      {uploadingCover ? 'Загрузка...' : draft.cover ? 'Изменить обложку' : 'Загрузить обложку'}
                      <input type="file" accept="image/*" onChange={handleCoverUpload} style={{ display: 'none' }} />
                    </label>
                    {draft.cover && (
                      <a href={draft.cover} target="_blank" rel="noreferrer" style={{ color: 'var(--brand-accent)' }}>
                        ✓ Загружена
                      </a>
                    )}
                  </div>
                </div>
                <div className="form-group" style={{ flex: '2 1 320px' }}>
                  <label className="field-label">Допустимые форматы участия</label>
                  <div style={{ display: 'flex', gap: '1.25rem', paddingTop: '0.35rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={draft.allow_solo !== false}
                        onChange={(e) => setDraft({ ...draft, allow_solo: e.target.checked })}
                      />
                      Соло (Solo)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={draft.allow_couple !== false}
                        onChange={(e) => setDraft({ ...draft, allow_couple: e.target.checked })}
                      />
                      Пары (Couple)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(draft.allow_team)}
                        onChange={(e) => setDraft({ ...draft, allow_team: e.target.checked })}
                      />
                      Команды / Синхрон
                    </label>
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="field-label">Правила регистрации и описание</label>
                <textarea
                  rows={3}
                  className="text-input"
                  value={draft.registration_rules || ''}
                  onChange={(e) => setDraft({ ...draft, registration_rules: e.target.value })}
                  placeholder="Открытая регистрация согласно правилам турнира..."
                />
              </div>

              {/* Contacts */}
              <div className="club-invite-section" style={{ padding: '1rem', marginBottom: '0' }}>
                <div className="club-invite-header" style={{ marginBottom: '0.6rem' }}>
                  <h4 style={{ margin: 0 }}>Контакты организаторов</h4>
                  <button
                    type="button"
                    className="secondary-button"
                    style={{ padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        organizer_contacts: [
                          ...prev.organizer_contacts,
                          { full_name: '', role: 'Organizer', email: '', phone: '' },
                        ],
                      }))
                    }
                  >
                    + Добавить контакт
                  </button>
                </div>
                {draft.organizer_contacts.length === 0 ? (
                  <p className="muted-hint" style={{ margin: 0 }}>Контакты не добавлены.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {draft.organizer_contacts.map((c, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          className="text-input"
                          style={{ flex: '1 1 160px', padding: '0.4rem 0.6rem' }}
                          placeholder="ФИО"
                          value={c.full_name}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              organizer_contacts: prev.organizer_contacts.map((item, i) =>
                                i === idx ? { ...item, full_name: e.target.value } : item
                              ),
                            }))
                          }
                        />
                        <input
                          type="email"
                          className="text-input"
                          style={{ flex: '1 1 180px', padding: '0.4rem 0.6rem' }}
                          placeholder="Email"
                          value={c.email}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              organizer_contacts: prev.organizer_contacts.map((item, i) =>
                                i === idx ? { ...item, email: e.target.value } : item
                              ),
                            }))
                          }
                        />
                        <input
                          type="text"
                          className="text-input"
                          style={{ flex: '1 1 140px', padding: '0.4rem 0.6rem' }}
                          placeholder="Телефон"
                          value={c.phone}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              organizer_contacts: prev.organizer_contacts.map((item, i) =>
                                i === idx ? { ...item, phone: e.target.value } : item
                              ),
                            }))
                          }
                        />
                        <button
                          type="button"
                          style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              organizer_contacts: prev.organizer_contacts.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: AGE GROUPS */}
          {activeTab === 'ages' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setDraft((prev) => ({ ...prev, age_groups: WDO_STANDARD_AGES }))}
                >
                  ⚡ Заполнить по стандарту WDO / WDSF
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      age_groups: [...prev.age_groups, { group_code: '', title: '', age_from: null, age_to: null }],
                    }))
                  }
                >
                  + Добавить возрастную группу
                </button>
              </div>

              <div className="club-table-container">
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Код (например Kids-1)</th>
                      <th>Отображаемое название</th>
                      <th>Возраст от</th>
                      <th>Возраст до</th>
                      <th style={{ width: '40px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.age_groups.map((ag, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.55rem' }}
                            value={ag.group_code}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                age_groups: prev.age_groups.map((item, i) =>
                                  i === idx ? { ...item, group_code: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.55rem' }}
                            value={ag.title}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                age_groups: prev.age_groups.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.55rem', width: '80px' }}
                            value={ag.age_from ?? ''}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                age_groups: prev.age_groups.map((item, i) =>
                                  i === idx ? { ...item, age_from: e.target.value ? Number(e.target.value) : null } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.55rem', width: '80px' }}
                            value={ag.age_to ?? ''}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                age_groups: prev.age_groups.map((item, i) =>
                                  i === idx ? { ...item, age_to: e.target.value ? Number(e.target.value) : null } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                age_groups: prev.age_groups.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: FEE TIERS (ENTRY FEES MATRIX) */}
          {activeTab === 'fees' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <button type="button" className="secondary-button" onClick={applyFeeTiersToCategories}>
                  ⚡ Применить тарифы ко всем категориям
                </button>
                <button type="button" className="primary-button" onClick={addFeeTierRow}>
                  + Добавить тариф
                </button>
              </div>

              <div className="club-table-container">
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Программа (Entry Type)</th>
                      <th>Раздел</th>
                      <th>Расчёт</th>
                      <th>Solo Early</th>
                      <th>Solo Final</th>
                      <th>Couple Early</th>
                      <th>Couple Final</th>
                      <th style={{ width: '36px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.fee_tiers.map((ft, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.5rem', minWidth: '150px' }}
                            value={ft.title}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem' }}
                            value={ft.section_type}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, section_type: e.target.value as TournamentSectionType } : item
                                ),
                              }))
                            }
                          >
                            {SECTION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem' }}
                            value={ft.pricing_unit}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx
                                    ? { ...item, pricing_unit: e.target.value as 'Per Category' | 'Per Dance' }
                                    : item
                                ),
                              }))
                            }
                          >
                            <option value="Per Category">За категорию</option>
                            <option value="Per Dance">За 1 танец</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '78px' }}
                            value={ft.solo_early_price}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, solo_early_price: Number(e.target.value) || 0 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '78px' }}
                            value={ft.solo_final_price}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, solo_final_price: Number(e.target.value) || 0 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '78px' }}
                            value={ft.couple_early_price}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, couple_early_price: Number(e.target.value) || 0 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '78px' }}
                            value={ft.couple_final_price}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.map((item, i) =>
                                  i === idx ? { ...item, couple_final_price: Number(e.target.value) || 0 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                fee_tiers: prev.fee_tiers.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: CATEGORIES GRID */}
          {activeTab === 'categories' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="secondary-button"
                    style={{
                      padding: '0.35rem 0.7rem',
                      fontSize: '0.82rem',
                      borderColor: catSectionFilter === 'all' ? 'var(--brand-accent)' : undefined,
                    }}
                    onClick={() => setCatSectionFilter('all')}
                  >
                    Все ({draft.categories.length})
                  </button>
                  {SECTION_OPTIONS.map((sec) => {
                    const count = draft.categories.filter((c) => c.section_type === sec).length
                    if (count === 0) return null
                    return (
                      <button
                        key={sec}
                        type="button"
                        className="secondary-button"
                        style={{
                          padding: '0.35rem 0.7rem',
                          fontSize: '0.82rem',
                          borderColor: catSectionFilter === sec ? 'var(--brand-accent)' : undefined,
                        }}
                        onClick={() => setCatSectionFilter(sec)}
                      >
                        {sec} ({count})
                      </button>
                    )
                  })}
                </div>
                <button type="button" className="primary-button" onClick={addCategoryRow}>
                  + Добавить категорию
                </button>
              </div>

              <div className="club-table-container" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Раздел и Программа</th>
                      <th>Название категории</th>
                      <th>Формат</th>
                      <th>Возраст</th>
                      <th>Танцы</th>
                      <th>Early / Final ({draft.currency})</th>
                      <th style={{ width: '36px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCategories.map(({ cat, idx }) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{cat.section_type}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{cat.program}</div>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.5rem', minWidth: '200px' }}
                            value={cat.category_title}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                categories: prev.categories.map((item, i) =>
                                  i === idx ? { ...item, category_title: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem' }}
                            value={cat.participation_type}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                categories: prev.categories.map((item, i) =>
                                  i === idx
                                    ? { ...item, participation_type: e.target.value as 'Solo' | 'Couple' }
                                    : item
                                ),
                              }))
                            }
                          >
                            <option value="Solo">Solo</option>
                            <option value="Couple">Couple</option>
                            <option value="Team">Team</option>
                          </select>
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                          {cat.age_from ?? '—'}–{cat.age_to ?? '—'}
                        </td>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '120px' }}
                            value={cat.dances_list || ''}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                categories: prev.categories.map((item, i) =>
                                  i === idx ? { ...item, dances_list: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                            <input
                              type="number"
                              className="text-input"
                              style={{ padding: '0.3rem 0.4rem', width: '68px' }}
                              value={cat.early_bird_price}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  categories: prev.categories.map((item, i) =>
                                    i === idx ? { ...item, early_bird_price: Number(e.target.value) || 0 } : item
                                  ),
                                }))
                              }
                            />
                            <span>/</span>
                            <input
                              type="number"
                              className="text-input"
                              style={{ padding: '0.3rem 0.4rem', width: '68px' }}
                              value={cat.regular_price}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  categories: prev.categories.map((item, i) =>
                                    i === idx ? { ...item, regular_price: Number(e.target.value) || 0 } : item
                                  ),
                                }))
                              }
                            />
                          </div>
                          {cat.pricing_unit === 'Per Dance' && (
                            <div style={{ fontSize: '0.72rem', color: 'var(--brand-accent)' }}>за 1 танец</div>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                categories: prev.categories.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: TICKETS */}
          {activeTab === 'tickets' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                <button type="button" className="primary-button" onClick={addTicketRow}>
                  + Добавить билет
                </button>
              </div>

              <div className="club-table-container">
                <table className="club-data-table">
                  <thead>
                    <tr>
                      <th>Название билета</th>
                      <th>Тип</th>
                      <th>Цена ({draft.currency})</th>
                      <th>Питание (With Food)</th>
                      <th>Лимит мест</th>
                      <th style={{ width: '36px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {draft.tickets.map((tk, idx) => (
                      <tr key={idx}>
                        <td>
                          <input
                            type="text"
                            className="text-input"
                            style={{ padding: '0.35rem 0.5rem', minWidth: '220px' }}
                            value={tk.title}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tickets: prev.tickets.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <select
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem' }}
                            value={tk.type}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tickets: prev.tickets.map((item, i) =>
                                  i === idx
                                    ? { ...item, type: e.target.value as TournamentTicketDraftItem['type'] }
                                    : item
                                ),
                              }))
                            }
                          >
                            <option value="Competitor Entrance">Входной билет спортсмена</option>
                            <option value="Standard">Взрослый зрительский</option>
                            <option value="Child">Детский билет</option>
                            <option value="Free Child">Бесплатный детский</option>
                            <option value="VIP">VIP</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '90px' }}
                            value={tk.price}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tickets: prev.tickets.map((item, i) =>
                                  i === idx ? { ...item, price: Number(e.target.value) || 0 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(tk.includes_food)}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  tickets: prev.tickets.map((item, i) =>
                                    i === idx ? { ...item, includes_food: e.target.checked } : item
                                  ),
                                }))
                              }
                            />
                            🍽️ С питанием
                          </label>
                        </td>
                        <td>
                          <input
                            type="number"
                            className="text-input"
                            style={{ padding: '0.35rem 0.45rem', width: '80px' }}
                            value={tk.capacity}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                tickets: prev.tickets.map((item, i) =>
                                  i === idx ? { ...item, capacity: Number(e.target.value) || 100 } : item
                                ),
                              }))
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer' }}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                tickets: prev.tickets.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ✕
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

        {/* Footer */}
        <div className="club-modal-footer">
          <div className="muted-hint" style={{ fontSize: '0.86rem' }}>
            Категорий: <strong>{draft.categories.length}</strong> • Тарифов: <strong>{draft.fee_tiers.length}</strong> • Билетов: <strong>{draft.tickets.length}</strong>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="secondary-button"
              disabled={saving}
              onClick={() => void handleSave(false)}
            >
              Сохранить черновик
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={saving}
              onClick={() => void handleSave(true)}
            >
              {saving ? 'Сохранение...' : '✓ Одобрить и опубликовать'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
