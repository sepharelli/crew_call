export type Role = 'admin' | 'crew'

export type Profile = {
  id: string
  full_name: string | null
  email: string
  phone: string | null
  role: Role
}
