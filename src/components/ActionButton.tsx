import { useState, type ReactNode } from 'react'
import { errorMessage } from '../lib/format'

type Props = {
  className: string
  label: string
  action: () => Promise<void>
  children: ReactNode
}

export default function ActionButton({ className, label, action, children }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }

  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={label}
        disabled={busy}
        onClick={handleClick}
      >
        {children}
      </button>
      {error && (
        <p className="form-error action-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
