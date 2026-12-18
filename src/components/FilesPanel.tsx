import { useState, type ChangeEvent } from 'react'
import { removeFile, uploadFile } from '../lib/admin'
import { errorMessage } from '../lib/format'
import type { EventFile } from '../lib/types'
import ActionButton from './ActionButton'

type Props = { eventId: string; files: EventFile[]; onChange: () => Promise<void> }

export default function FilesPanel({ eventId, files, onChange }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const picked = [...(input.files ?? [])]
    setUploading(true)
    setError(null)
    const failed: string[] = []
    for (const file of picked) {
      try {
        await uploadFile(eventId, file)
      } catch (e) {
        failed.push(`${file.name}: ${errorMessage(e)}`)
      }
    }
    // so picking the same file again still fires a change
    input.value = ''
    if (failed.length > 0) setError(failed.join('\n'))
    await onChange()
    setUploading(false)
  }

  return (
    <section className="card">
      <h2>Files</h2>
      {files.length === 0 && <p className="muted">No files yet.</p>}
      <ul className="files">
        {files.map((file) => (
          <li key={file.id} className="panel-row">
            <span className="panel-name">{file.file_name}</span>
            <ActionButton
              className="button button-small button-outline"
              label={`Remove ${file.file_name}`}
              action={async () => {
                if (!window.confirm(`Remove ${file.file_name}?`)) return
                await removeFile(file)
                await onChange()
              }}
            >
              Remove
            </ActionButton>
          </li>
        ))}
      </ul>
      <label className="file-input">
        Add files
        <input type="file" multiple disabled={uploading} onChange={handleFiles} />
      </label>
      {uploading && <p role="status">Uploading…</p>}
      {error && (
        <p className="form-error event-text" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
