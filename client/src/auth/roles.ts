import type { Role } from '../api/types'

export const ROLE_LABELS: Record<Role, string> = {
  EMPLOYEE: 'Employee',
  AGENT: 'Agent',
  ADMIN: 'Admin',
}

export const ROLE_HOME: Record<Role, string> = {
  EMPLOYEE: '/employee',
  AGENT: '/alltickets',
  ADMIN: '/admin',
}

export function homePath(role: Role): string {
  return ROLE_HOME[role]
}
