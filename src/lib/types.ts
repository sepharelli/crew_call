export type Role = 'admin' | 'crew'

export type Profile = {
  id: string
  full_name: string | null
  email: string
  phone: string | null
  role: Role
}

export type AssignmentStatus = 'requested' | 'approved' | 'denied'

export type Assignment = {
  id: string
  status: AssignmentStatus
  user_id: string
}

export type PositionType = {
  id: number
  name: string
  sort_order: number
}

export type Position = {
  id: string
  quantity_needed: number
  type: PositionType
  assignments: Assignment[]
}

export type EventSummary = {
  id: string
  name: string
  venue_name: string | null
  address: string | null
  call_time: string
  start_time: string
  end_time: string
}

export type DashboardEvent = EventSummary & {
  positions: Position[]
}

export type CrewAssignment = Assignment & {
  profile: Pick<Profile, 'full_name' | 'email'>
}

export type CrewPosition = Omit<Position, 'assignments'> & {
  assignments: CrewAssignment[]
}

export type EventFile = {
  id: string
  storage_path: string
  file_name: string
}

export type EventDetails = EventSummary & {
  organizer: string | null
  needs: string | null
  details: string | null
  positions: CrewPosition[]
  files: EventFile[]
  ended: boolean
}

export type ScheduleEntry = {
  id: string
  status: AssignmentStatus
  position: {
    type: PositionType
    event: EventSummary
  }
}

export type Location = {
  id: string
  name: string
  address: string | null
}

export type EventFields = {
  name: string
  organizer: string | null
  venue_name: string | null
  address: string | null
  call_time: string
  start_time: string
  end_time: string
  needs: string | null
  details: string | null
}

export type PendingRequest = {
  id: string
  user_id: string
  created_at: string
  profile: Pick<Profile, 'full_name' | 'email'>
  position: {
    quantity_needed: number
    type: PositionType
    assignments: Pick<Assignment, 'status'>[]
    event: EventSummary
  }
  conflicts: EventSummary[]
}

export type Staffing = 'full' | 'partial' | 'empty'

export type CalendarEvent = EventSummary & {
  staffing: Staffing
  filled: number
  needed: number
}
