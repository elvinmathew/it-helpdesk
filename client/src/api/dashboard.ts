import {
  mockAdminDashboard,
  mockAgentDashboard,
  mockEmployeeDashboard,
} from './mock/dashboard'
import type {
  AdminDashboard,
  AgentDashboard,
  EmployeeDashboard,
} from './types'

/**
 * The Spring Boot backend does not expose /dashboard/* yet, so every role's
 * summary is computed from the in-browser mock data.
 */
export const dashboardApi = {
  employee(): Promise<EmployeeDashboard> {
    return mockEmployeeDashboard()
  },

  agent(): Promise<AgentDashboard> {
    return mockAgentDashboard()
  },

  admin(): Promise<AdminDashboard> {
    return mockAdminDashboard()
  },
}
