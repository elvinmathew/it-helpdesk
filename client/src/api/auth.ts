import { request, USE_MOCK } from './client'
import { mockLogin, mockRegister } from './mock/auth'
import type { AuthResponse, LoginInput, RegisterInput } from './types'

/**
 * Auth contract (Spring Boot):
 *
 *   POST /auth/login    -> { token, user }
 *   POST /auth/register -> { token, user }  (201, also signs the user in)
 */
export const authApi = {
  login(input: LoginInput): Promise<AuthResponse> {
    if (USE_MOCK) {
      return mockLogin(input)
    }

    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
    })
  },

  register(input: RegisterInput): Promise<AuthResponse> {
    if (USE_MOCK) {
      return mockRegister(input)
    }

    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: input,
    })
  },
}
