import type { ReactNode } from 'react'
import { useAuth } from '../auth/auth-context'
import { cancelRequest, requestPosition } from '../lib/events'
import type { Position } from '../lib/types'
import ActionButton from './ActionButton'

type Props = {
  position: Position
  eventName: string
  ended?: boolean
  onChange: () => Promise<void>
  children?: ReactNode
}

export default function PositionRow({ position, eventName, ended, onChange, children }: Props) {
  const { profile } = useAuth()
  if (!profile) return null
  const userId = profile.id

  const { type, quantity_needed, assignments } = position
  const filled = assignments.filter((a) => a.status === 'approved').length
  const open = filled < quantity_needed
  const mine = assignments.find((a) => a.user_id === userId)

  function renderAction() {
    if (mine?.status === 'approved') return <span className="position-note">You're on this</span>
    if (ended) return null
    if (mine?.status === 'denied') return <span className="position-note">Not approved</span>
    if (mine) {
      return (
        <>
          <span className="position-note">Requested</span>
          <ActionButton
            className="button button-small button-outline"
            label={`Cancel ${type.name} request for ${eventName}`}
            action={async () => {
              await cancelRequest(mine.id)
              await onChange()
            }}
          >
            Cancel
          </ActionButton>
        </>
      )
    }
    if (!open) return <span className="position-note">Full</span>
    return (
      <ActionButton
        className="button button-small button-accent"
        label={`Request ${type.name} for ${eventName}`}
        action={async () => {
          await requestPosition(position.id, userId)
          await onChange()
        }}
      >
        Request
      </ActionButton>
    )
  }

  return (
    <li className="position">
      <span className={open ? 'staffing staffing-open' : 'staffing'}>
        {type.name} {filled}/{quantity_needed}
      </span>
      {renderAction()}
      {children}
    </li>
  )
}
