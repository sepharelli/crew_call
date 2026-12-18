import { useState, type FormEvent } from 'react'
import ActionButton from '../components/ActionButton'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import { deleteLocation, fetchLocations, saveLocation } from '../lib/admin'
import { errorMessage } from '../lib/format'
import type { Location } from '../lib/types'
import { useLoad } from '../lib/useLoad'

export default function Locations() {
  const { loading, data: locations, error, reload } = useLoad(fetchLocations)
  const [editing, setEditing] = useState<Location | null>(null)

  if (loading) return <Loading />

  return (
    <>
      <h1>Locations</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      <div className="side-form">
        <LocationForm
          key={editing?.id ?? 'new'}
          location={editing}
          onSaved={reload}
          onClose={() => setEditing(null)}
        />
        {locations && (
          <div className="card">
            {locations.length === 0 ? (
              <p className="muted">No saved locations yet.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Venue</th>
                    <th>Address</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((location) => (
                    <tr key={location.id}>
                      <td>
                        <strong>{location.name}</strong>
                      </td>
                      <td>{location.address}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="button button-small button-outline"
                            aria-label={`Edit ${location.name}`}
                            onClick={() => setEditing(location)}
                          >
                            Edit
                          </button>
                          <ActionButton
                            className="button button-small button-outline"
                            label={`Remove ${location.name}`}
                            action={async () => {
                              if (!window.confirm(`Remove ${location.name}?`)) return
                              await deleteLocation(location.id)
                              if (editing?.id === location.id) setEditing(null)
                              await reload()
                            }}
                          >
                            Remove
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </>
  )
}

type FormProps = {
  location: Location | null
  onSaved: () => Promise<void>
  onClose: () => void
}

function LocationForm({ location, onSaved, onClose }: FormProps) {
  const [name, setName] = useState(location?.name ?? '')
  const [address, setAddress] = useState(location?.address ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (!name.trim()) throw new Error('Enter a venue name.')
      await saveLocation({ name: name.trim(), address: address.trim() || null }, location?.id)
      setName('')
      setAddress('')
      await onSaved()
      onClose()
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>{location ? 'Edit location' : 'Add a location'}</h2>
      <label>
        Venue
        <input required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Address
        <input value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      {location && <p className="muted">Events already using this location won't change.</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? 'Saving…' : 'Save'}
      </button>
      {location && (
        <button type="button" className="button button-outline" onClick={onClose}>
          Cancel
        </button>
      )}
    </form>
  )
}
