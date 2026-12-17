import { request, USE_MOCK } from './client'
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
 * Admin contract (Spring Boot):
 *
 *   GET   /admin/users                     -> User[]
 *   PATCH /admin/users/{id}/role           -> User          ({ role })
 *   PATCH /admin/users/{id}/active         -> User          ({ active })
 *   POST  /admin/statuses                  -> Status (201)  ({ name })
 *   PATCH /admin/statuses/{id}             -> Status        ({ active?, name? })
 *   POST  /admin/categories                -> Category (201)({ name })
 *   PATCH /admin/categories/{id}           -> Category      ({ active?, name? })
 *
 * Automation settings still fall back to the mock; the backend exposes rules
 * under /rules with a different shape.
 */
export const adminApi = {
  users(): Promise<User[]> {
    if (USE_MOCK) {
      return mockListUsers()
    }

    return request<User[]>('/admin/users')
  },

  setUserRole(userId: number, role: Role): Promise<User> {
    if (USE_MOCK) {
      return mockSetUserRole(userId, role)
    }

    return request<User>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: { role },
    })
  },

  setUserActive(userId: number, active: boolean): Promise<User> {
    if (USE_MOCK) {
      return mockSetUserActive(userId, active)
    }

    return request<User>(`/admin/users/${userId}/active`, {
      method: 'PATCH',
      body: { active },
    })
  },

  createStatus(name: string): Promise<Status> {
    if (USE_MOCK) {
      return mockCreateStatus(name)
    }

    return request<Status>('/admin/statuses', {
      method: 'POST',
      body: { name },
    })
  },

  setStatusActive(statusId: number, active: boolean): Promise<Status> {
    if (USE_MOCK) {
      return mockSetStatusActive(statusId, active)
    }

    return request<Status>(`/admin/statuses/${statusId}`, {
      method: 'PATCH',
      body: { active },
    })
  },

  createCategory(name: string): Promise<Category> {
    if (USE_MOCK) {
      return mockCreateCategory(name)
    }

    return request<Category>('/admin/categories', {
      method: 'POST',
      body: { name },
    })
  },

  setCategoryActive(categoryId: number, active: boolean): Promise<Category> {
    if (USE_MOCK) {
      return mockSetCategoryActive(categoryId, active)
    }

    return request<Category>(`/admin/categories/${categoryId}`, {
      method: 'PATCH',
      body: { active },
    })
  },

  settings(): Promise<HelpdeskSettings> {
    return mockGetSettings()
  },

  saveSettings(input: HelpdeskSettings): Promise<HelpdeskSettings> {
    return mockSaveSettings(input)
  },
}
