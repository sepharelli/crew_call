import { Link } from 'react-router'
import { fetchLocations, saveLocation } from '../lib/admin'
import { useLoad } from '../lib/useLoad'
import ActionButton from './ActionButton'

type Props = {
  name: string
  address: string
  onPick: (name: string, address: string) => void
}

export default function LocationPicker({ name, address, onPick }: Props) {
  const { data: locations, error, reload } = useLoad(fetchLocations)
  const current = locations?.find(
    (l) => l.name === name.trim() && (l.address ?? '') === address.trim(),
  )

  return (
    <div className="field-wide location-picker">
      <label>
        Saved location
        <select
          value={current?.id ?? ''}
          disabled={!locations}
          onChange={(e) => {
            const picked = locations?.find((l) => l.id === e.target.value)
            if (picked) onPick(picked.name, picked.address ?? '')
          }}
        >
          <option value="">Pick a saved location…</option>
          {locations?.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="form-error">Couldn't load saved locations: {error}</p>}
      <div className="row-links">
        {locations && !current && name.trim() && (
          <ActionButton
            className="link-button"
            label="Save this location"
            action={async () => {
              await saveLocation({ name: name.trim(), address: address.trim() || null })
              await reload()
            }}
          >
            Save this location
          </ActionButton>
        )}
        {/* new tab so a half filled form isn't lost */}
        <Link to="/admin/locations" target="_blank">
          Manage locations
        </Link>
      </div>
    </div>
  )
}
