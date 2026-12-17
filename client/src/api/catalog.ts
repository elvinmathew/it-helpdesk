import { mockListCategories, mockListStatuses } from './mock/tickets'
import type { Category, Status } from './types'

/**
 * The Spring Boot backend does not expose /statuses or /categories yet, so the
 * catalog is always served from the mock (IDs and order mirror DataSeeder) even
 * while auth and tickets talk to the real API.
 */
export const catalogApi = {
  statuses(): Promise<Status[]> {
    return mockListStatuses()
  },

  categories(): Promise<Category[]> {
    return mockListCategories()
  },
}
