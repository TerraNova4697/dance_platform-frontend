import { useState, type FormEvent, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FrappeApiError } from '../../api/frappe'
import {
  submitClubApplication,
  type ClubStatusResponse,
  type ClubVerificationDocument,
} from '../../api/clubCabinet'
import { uploadProfilePhoto } from '../../api/onboarding'
import type { CabinetPerson } from '../../api/trainerCabinet'
import { CitySelectInput } from '../../components/CitySelectInput'
import { CountryPhoneInput } from '../../components/CountryPhoneInput'
import { routes } from '../../routes'
import { formatDateTime } from '../../utils/date'
import './club.css'

type ClubApplicationSectionProps = {
  person: CabinetPerson
  clubStatus: ClubStatusResponse | undefined
  onReloadContext: () => Promise<void>
  onSwitchToCabinet?: () => void
}

export function ClubApplicationSection({
  person,
  clubStatus,
  onReloadContext,
}: ClubApplicationSectionProps) {
  const navigate = useNavigate()
  const club = clubStatus?.club
  const vStatus = clubStatus?.verification_status || club?.verification_status

  const [clubName, setClubName] = useState(club?.club_name || club?.title || '')
  const [legalName, setLegalName] = useState(club?.legal_name || '')
  const [bin, setBin] = useState(club?.registration_number || '')
  const [city, setCity] = useState(club?.city || person.city || 'Астана')
  const [address, setAddress] = useState(club?.address || '')
  const [phone, setPhone] = useState(club?.phone || person.phone || '')
  const [email, setEmail] = useState(club?.email || person.email || '')
  const [website, setWebsite] = useState(club?.website || '')
  const [description, setDescription] = useState(club?.description || '')
  const [logo, setLogo] = useState(club?.logo || '')

  const [docs, setDocs] = useState<ClubVerificationDocument[]>(
    club?.verification_documents && club.verification_documents.length > 0
      ? club.verification_documents
      : [
          {
            document_type: 'Справка о государственной регистрации',
            document_number: '',
            file: '',
            expiry_date: '',
          },
        ]
  )

  const [editingSubmitted, setEditingSubmitted] = useState(false)
  const [uploadingDocIdx, setUploadingDocIdx] = useState<number | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    setError(null)
    try {
      const url = await uploadProfilePhoto(file)
      setLogo(url)
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setError(err.message)
      else setError('Не удалось загрузить логотип.')
    } finally {
      setUploadingLogo(false)
    }
  }

  async function handleDocFileUpload(idx: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDocIdx(idx)
    setError(null)
    try {
      const url = await uploadProfilePhoto(file)
      setDocs((prev) => prev.map((d, i) => (i === idx ? { ...d, file: url } : d)))
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setError(err.message)
      else setError('Не удалось загрузить файл документа.')
    } finally {
      setUploadingDocIdx(null)
    }
  }

  function addDocRow() {
    setDocs((prev) => [
      ...prev,
      {
        document_type: 'Свидетельство / Устав / Доверенность',
        document_number: '',
        file: '',
        expiry_date: '',
      },
    ])
  }

  function removeDocRow(idx: number) {
    setDocs((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!clubName.trim()) {
      setError('Укажите название клуба.')
      return
    }
    if (!city.trim()) {
      setError('Укажите город базирования клуба.')
      return
    }
    if (!phone.trim()) {
      setError('Укажите контактный номер телефона клуба.')
      return
    }

    setSubmitting(true)
    try {
      const res = await submitClubApplication({
        club_id: club?.name,
        club_name: clubName.trim(),
        legal_name: legalName.trim() || undefined,
        registration_number: bin.trim() || undefined,
        country: 'KZ',
        city: city.trim(),
        address: address.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        logo: logo || undefined,
        verification_documents: docs.filter((d) => Boolean(d.file)),
      })
      setSuccess(res.message)
      setEditingSubmitted(false)
      await onReloadContext()
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) setError(err.message)
      else setError('Не удалось отправить заявку на регистрацию клуба.')
    } finally {
      setSubmitting(false)
    }
  }

  const isPendingReview =
    club && (vStatus === 'Submitted' || vStatus === 'Under Review') && !editingSubmitted

  return (
    <section className="cabinet-card tab-content-card">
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
        <div>
          <h3 style={{ margin: 0 }}>Регистрация танцевального клуба</h3>
          <p className="muted-hint" style={{ margin: '0.3rem 0 0 0' }}>
            Подайте заявку на создание клуба. После проверки администратором платформы вам откроется
            кабинет владельца клуба для управления составом и турнирами.
          </p>
        </div>
        {clubStatus?.is_admin && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate(routes.adminHostApplications)}
          >
            🛡️ Панель модерации заявок
          </button>
        )}
      </div>

      {success && (
        <div className="cabinet-success-banner" role="status" style={{ marginBottom: '1rem' }}>
          ✓ {success}
          <button type="button" onClick={() => setSuccess(null)}>
            ×
          </button>
        </div>
      )}
      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          ⚠️ {error}
          <button type="button" onClick={() => setError(null)}>
            ×
          </button>
        </div>
      )}

      {/* Status Banners */}
      {club && (vStatus === 'Submitted' || vStatus === 'Under Review') && (
        <div className="club-app-status-banner submitted">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              <h4 style={{ margin: '0 0 0.35rem 0', color: 'var(--brand-accent-hover, #d4af8c)' }}>
                ⏳ Заявка отправлена и находится на рассмотрении
              </h4>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Дата подачи: <strong>{club.submitted_at ? formatDateTime(club.submitted_at) : 'Сегодня'}</strong> •
                Клуб: <strong>{club.club_name || club.title}</strong> ({club.city || 'Город не указан'})
              </p>
            </div>
            {!editingSubmitted && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => setEditingSubmitted(true)}
              >
                ✎ Дополнить / изменить заявку
              </button>
            )}
          </div>
        </div>
      )}

      {club && vStatus === 'Changes Requested' && (
        <div className="club-app-status-banner changes">
          <h4 style={{ margin: '0 0 0.4rem 0', color: '#fcd34d' }}>
            ✎ Администратор запросил изменения по заявке
          </h4>
          <p
            style={{
              margin: 0,
              marginBottom: '0.4rem',
              fontSize: '0.94rem',
              color: 'var(--text-primary)',
            }}
          >
            <strong>Комментарий администратора:</strong>{' '}
            {club.review_comment || 'Пожалуйста, проверьте корректность информации и прикрепленных документов.'}
          </p>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Внесите необходимые исправления в форму ниже и отправьте заявку повторно.
          </span>
        </div>
      )}

      {club && vStatus === 'Rejected' && (
        <div className="club-app-status-banner rejected">
          <h4 style={{ margin: '0 0 0.4rem 0', color: '#fda4af' }}>
            ✕ Заявка на регистрацию клуба отклонена
          </h4>
          <p
            style={{
              margin: '0 0 0.4rem 0',
              fontSize: '0.94rem',
              color: 'var(--text-primary)',
            }}
          >
            <strong>Причина:</strong> {club.review_comment || 'Данные не прошли верификацию.'}
          </p>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Вы можете скорректировать данные в анкете ниже и подать заявку повторно.
          </span>
        </div>
      )}

      {/* Read-only details if pending and not editing */}
      {isPendingReview ? (
        <div className="admin-details-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="admin-detail-item">
            <span className="admin-detail-label">Название клуба</span>
            <span className="admin-detail-value">{club.club_name || club.title}</span>
          </div>
          <div className="admin-detail-item">
            <span className="admin-detail-label">Юридическое наименование</span>
            <span className="admin-detail-value">{club.legal_name || 'Не указано'}</span>
          </div>
          <div className="admin-detail-item">
            <span className="admin-detail-label">БИН / Гос. регистрация</span>
            <span className="admin-detail-value">{club.registration_number || 'Не указан'}</span>
          </div>
          <div className="admin-detail-item">
            <span className="admin-detail-label">Город и адрес</span>
            <span className="admin-detail-value">
              {club.city}
              {club.address ? `, ${club.address}` : ''}
            </span>
          </div>
          <div className="admin-detail-item">
            <span className="admin-detail-label">Телефон и Email</span>
            <span className="admin-detail-value">
              {club.phone} {club.email ? `• ${club.email}` : ''}
            </span>
          </div>
          <div className="admin-detail-item">
            <span className="admin-detail-label">Прикрепленные документы</span>
            <span className="admin-detail-value">
              {club.verification_documents && club.verification_documents.length > 0 ? (
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {club.verification_documents.map((d, i) => (
                    <li key={i}>
                      {d.document_type} {d.document_number ? `(№${d.document_number})` : ''} —{' '}
                      <a
                        href={d.file}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        Открыть файл
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                'Нет прикрепленных документов'
              )}
            </span>
          </div>
        </div>
      ) : (
        /* Application form */
        <form onSubmit={handleSubmit} className="trainer-form">
          {/* Logo upload */}
          <div className="profile-photo-section" style={{ marginBottom: '1.25rem' }}>
            <div className="club-logo-avatar">
              {logo ? (
                <img
                  src={logo}
                  alt="Логотип клуба"
                  style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }}
                />
              ) : (
                <span>🏛️</span>
              )}
            </div>
            <div className="profile-photo-actions">
              <label className="secondary-button" style={{ cursor: 'pointer' }}>
                {uploadingLogo ? 'Загрузка...' : logo ? 'Изменить логотип' : 'Загрузить логотип'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                  style={{ display: 'none' }}
                />
              </label>
              <span className="muted-hint">PNG, JPG до 5 МБ. Рекомендуется квадратное изображение.</span>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: '1 1 300px' }}>
              <label htmlFor="club-name" className="field-label">
                Название клуба <span className="required-star">*</span>
              </label>
              <input
                id="club-name"
                type="text"
                className="text-input"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="например, ТСК «Грация»"
                required
              />
            </div>
            <div className="form-group" style={{ flex: '1 1 300px' }}>
              <label htmlFor="club-legal-name" className="field-label">
                Юридическое наименование (ТОО / ИП / ОО)
              </label>
              <input
                id="club-legal-name"
                type="text"
                className="text-input"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="ТОО «Академия Спортивного Танца»"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: '1 1 200px' }}>
              <label htmlFor="club-bin" className="field-label">
                БИН организации / ИИН руководителя
              </label>
              <input
                id="club-bin"
                type="text"
                className="text-input"
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                placeholder="12-значный БИН / ИИН"
              />
            </div>
            <div className="form-group" style={{ flex: '1 1 200px' }}>
              <CitySelectInput city={city} onCityChange={setCity} cityLabel="Город базирования *" />
            </div>
            <div className="form-group" style={{ flex: '1 1 280px' }}>
              <label htmlFor="club-address" className="field-label">
                Адрес зала / штаб-квартиры
              </label>
              <input
                id="club-address"
                type="text"
                className="text-input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="пр. Достык, 105, 3 этаж"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: '1 1 240px' }}>
              <label className="field-label">
                Контактный телефон <span className="required-star">*</span>
              </label>
              <CountryPhoneInput value={phone} onChange={setPhone} placeholder="+7 (___) ___-__-__" />
            </div>
            <div className="form-group" style={{ flex: '1 1 240px' }}>
              <label htmlFor="club-email" className="field-label">
                Email клуба
              </label>
              <input
                id="club-email"
                type="email"
                className="text-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="club@dance.kz"
              />
            </div>
            <div className="form-group" style={{ flex: '1 1 240px' }}>
              <label htmlFor="club-website" className="field-label">
                Сайт или Instagram
              </label>
              <input
                id="club-website"
                type="text"
                className="text-input"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://instagram.com/my_club"
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label htmlFor="club-desc" className="field-label">
              О клубе и направлениях
            </label>
            <textarea
              id="club-desc"
              rows={3}
              className="text-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Расскажите о традициях клуба, возрастных группах, спортивных дисциплинах и достижениях..."
            />
          </div>

          {/* Verification documents */}
          <div className="club-invite-section" style={{ marginTop: '1rem', marginBottom: '1.5rem' }}>
            <div className="club-invite-header">
              <div>
                <h4 style={{ margin: 0 }}>Верификационные документы клуба</h4>
                <p className="muted-hint" style={{ margin: '0.2rem 0 0 0' }}>
                  Прикрепите документы для подтверждения статуса клуба (справка о регистрации, устав или договор)
                </p>
              </div>
              <button type="button" className="secondary-button" onClick={addDocRow}>
                + Добавить документ
              </button>
            </div>

            <div className="club-table-container">
              <table className="club-docs-table">
                <thead>
                  <tr>
                    <th>Тип документа</th>
                    <th>Номер документа</th>
                    <th>Файл документа</th>
                    <th style={{ width: '40px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((doc, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          type="text"
                          className="text-input"
                          style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                          value={doc.document_type}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d, i) => (i === idx ? { ...d, document_type: e.target.value } : d))
                            )
                          }
                          placeholder="Тип документа"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="text-input"
                          style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                          value={doc.document_number || ''}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d, i) => (i === idx ? { ...d, document_number: e.target.value } : d))
                            )
                          }
                          placeholder="№ документа"
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <label
                            className="secondary-button"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}
                          >
                            {uploadingDocIdx === idx
                              ? 'Загрузка...'
                              : doc.file
                              ? 'Заменить файл'
                              : 'Выбрать файл'}
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={(e) => handleDocFileUpload(idx, e)}
                              disabled={uploadingDocIdx === idx}
                              style={{ display: 'none' }}
                            />
                          </label>
                          {doc.file && (
                            <a
                              href={doc.file}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                fontSize: '0.82rem',
                                color: 'var(--brand-accent)',
                                textDecoration: 'underline',
                              }}
                            >
                              ✓ Файл загружен
                            </a>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {docs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDocRow(idx)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#f87171',
                              cursor: 'pointer',
                              fontSize: '1.1rem',
                            }}
                            title="Удалить строку"
                          >
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '1rem',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginTop: '1.25rem',
            }}
          >
            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting
                ? 'Отправка...'
                : vStatus === 'Changes Requested' || editingSubmitted
                ? 'Сохранить и отправить повторно на рассмотрение'
                : 'Подать заявку на создание клуба'}
            </button>
            {editingSubmitted && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => setEditingSubmitted(false)}
              >
                Отмена
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
