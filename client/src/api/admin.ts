import {
  mockCreateCategory,
  mockCreateStatus,
  mockGetSettings,
  mockListUsers,
  mockSaveSettings,
  mockSetCategoryActive,
  mockSetStatusActive,
  mockSetUserActive,
  mockSetUserRole,
} from './mock/admin'
import type {
  Category,
  HelpdeskSettings,
  Role,
  Status,
  User,
} from './types'

/**
 * The Spring Boot backend does not expose /admin/* yet, so admin resources are
 * always served from the in-browser mock.
 */
export const adminApi = {
  users(): Promise<User[]> {
    return mockListUsers()
  },

  setUserRole(userId: number, role: Role): Promise<User> {
    return mockSetUserRole(userId, role)
  },

  setUserActive(userId: number, active: boolean): Promise<User> {
    return mockSetUserActive(userId, active)
  },

  createStatus(name: string): Promise<Status> {
    return mockCreateStatus(name)
  },

  setStatusActive(statusId: number, active: boolean): Promise<Status> {
    return mockSetStatusActive(statusId, active)
  },

  createCategory(name: string): Promise<Category> {
    return mockCreateCategory(name)
  },

  setCategoryActive(categoryId: number, active: boolean): Promise<Category> {
    return mockSetCategoryActive(categoryId, active)
  },

  settings(): Promise<HelpdeskSettings> {
    return mockGetSettings()
  },

  saveSettings(input: HelpdeskSettings): Promise<HelpdeskSettings> {
    return mockSaveSettings(input)
  },
}
