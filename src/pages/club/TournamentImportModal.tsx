import { useState, type DragEvent, type ChangeEvent } from 'react'
import { FrappeApiError } from '../../api/frappe'
import { parseTournamentDocument, type TournamentDraftPayload } from '../../api/clubCabinet'

type TournamentImportModalProps = {
  clubId: string
  onClose: () => void
  onParsed: (draft: TournamentDraftPayload, warnings: string[], engine: string) => void
}

export function TournamentImportModal({ clubId, onClose, onParsed }: TournamentImportModalProps) {
  const [dragging, setDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [parsing, setParsing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function processFile(file: File) {
    setSelectedFile(file)
    setError(null)
    setParsing(true)
    try {
      const res = await parseTournamentDocument(clubId, file)
      onParsed(res.draft, res.warnings || [], res.parser_engine)
    } catch (err: unknown) {
      if (err instanceof FrappeApiError) {
        setError(err.message)
      } else {
        setError('Не удалось распознать документ. Проверьте формат файла (.docx, .pdf, .xlsx, .csv).')
      }
    } finally {
      setParsing(false)
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void processFile(file)
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) void processFile(file)
  }

  return (
    <div className="club-modal-backdrop" role="dialog" aria-modal="true">
      <div className="club-modal-card" style={{ maxWidth: '580px' }}>
        <div className="club-modal-header">
          <div>
            <h3 style={{ margin: 0 }}>📄 Импорт соревнования из документа</h3>
            <p className="muted-hint" style={{ margin: '0.25rem 0 0 0' }}>
              Загрузите положение о турнире или регистрационную форму (.docx, .pdf, .xlsx, .csv)
            </p>
          </div>
          <button type="button" className="club-modal-close" onClick={onClose} disabled={parsing}>
            ×
          </button>
        </div>

        <div className="club-modal-body">
          {error && (
            <div className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
              ⚠️ {error}
            </div>
          )}

          <div
            className={`club-import-dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {parsing ? (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⏳</div>
                <div style={{ fontWeight: 600, color: 'var(--brand-accent-hover, #d4af8c)' }}>
                  Анализ документа и распознавание категорий...
                </div>
                <p className="muted-hint" style={{ marginTop: '0.4rem', fontSize: '0.85rem' }}>
                  Извлекаем возрастные группы, таблицы танцев, тарифы Early Bird и входные билеты ({selectedFile?.name})
                </p>
              </div>
            ) : (
              <>
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>📑</div>
                <div style={{ fontWeight: 600, marginBottom: '0.35rem' }}>
                  Перетащите файл сюда или выберите на устройстве
                </div>
                <p className="muted-hint" style={{ margin: '0 0 1rem 0', fontSize: '0.85rem' }}>
                  Поддерживаются регламенты WDO / WDSF в формате Word (.docx), PDF (.pdf), Excel (.xlsx, .csv)
                </p>
                <label className="primary-button" style={{ cursor: 'pointer', display: 'inline-block' }}>
                  Выбрать файл
                  <input
                    type="file"
                    accept=".docx,.pdf,.xlsx,.xlsm,.csv,.txt"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
              </>
            )}
          </div>

          <div className="club-import-hints">
            <strong>Что система распознает автоматически:</strong>
            <ul>
              <li>Название турнира, федерацию (WDO / WDSF), дату проведения и город</li>
              <li>Возрастные группы (Kids-1..2, Juvenals, Juniors, Youth, Amateur, Senior I–IV)</li>
              <li>Разделы (Single Dance, 2/3/4/5 Dance Challenge, Show Dance, Championships, 10 Dance) и наборы танцев</li>
              <li>Тарифную сетку (Early Bird до дедлайна / Final Price для Solo и Couple) и входные билеты</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
