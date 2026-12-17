import {
  ApiError,
  type Category,
  type HelpdeskSettings,
  type Role,
  type Status,
  type User,
} from '../types'
import {
  createCategoryRecord,
  createStatusRecord,
  currentUser,
  readSettings,
  requireRole,
  setCategoryActiveRecord,
  setStatusActiveRecord,
  writeSettings,
} from './db'
import {
  persistUsers,
  readUsers,
  toPublicUser,
  type StoredUser,
} from './storage'

const LATENCY_MS = 250

function wait(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
}

function updateUser(
  userId: number,
  update: (user: StoredUser) => StoredUser,
): User {
  const users = readUsers()
  const stored = users.find((user) => user.id === userId)

  if (!stored) {
    throw new ApiError('That user could not be found.', 404)
  }

  const updated = update(stored)
  persistUsers(users.map((user) => (user.id === userId ? updated : user)))
  return toPublicUser(updated)
}

function otherActiveAdmins(userId: number): number {
  return readUsers().filter(
    (user) => user.id !== userId && user.role === 'ADMIN' && user.active,
  ).length
}

export async function mockListUsers(): Promise<User[]> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return readUsers().map(toPublicUser)
}

export async function mockSetUserRole(
  userId: number,
  role: Role,
): Promise<User> {
  await wait()
  const actor = currentUser()
  requireRole(actor, ['ADMIN'])

  if (actor.id === userId) {
    throw new ApiError('You cannot change your own role.', 400)
  }

  return updateUser(userId, (user) => {
    if (
      user.role === 'ADMIN' &&
      role !== 'ADMIN' &&
      otherActiveAdmins(userId) === 0
    ) {
      throw new ApiError('Keep at least one active admin.', 400)
    }

    return { ...user, role }
  })
}

export async function mockSetUserActive(
  userId: number,
  active: boolean,
): Promise<User> {
  await wait()
  const actor = currentUser()
  requireRole(actor, ['ADMIN'])

  if (actor.id === userId) {
    throw new ApiError('You cannot deactivate your own account.', 400)
  }

  return updateUser(userId, (user) => {
    if (
      user.role === 'ADMIN' &&
      !active &&
      otherActiveAdmins(userId) === 0
    ) {
      throw new ApiError('Keep at least one active admin.', 400)
    }

    return { ...user, active }
  })
}

export async function mockCreateStatus(name: string): Promise<Status> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return createStatusRecord(name)
}

export async function mockSetStatusActive(
  statusId: number,
  active: boolean,
): Promise<Status> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return setStatusActiveRecord(statusId, active)
}

export async function mockCreateCategory(name: string): Promise<Category> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return createCategoryRecord(name)
}

export async function mockSetCategoryActive(
  categoryId: number,
  active: boolean,
): Promise<Category> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return setCategoryActiveRecord(categoryId, active)
}

export async function mockGetSettings(): Promise<HelpdeskSettings> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])
  return readSettings()
}

export async function mockSaveSettings(
  input: HelpdeskSettings,
): Promise<HelpdeskSettings> {
  await wait()
  requireRole(currentUser(), ['ADMIN'])

  if (
    !Number.isFinite(input.overdueHours) ||
    input.overdueHours < 1 ||
    input.overdueHours > 168
  ) {
    throw new ApiError('Use a number of hours between 1 and 168.', 400, {
      overdueHours: 'Use a number of hours between 1 and 168.',
    })
  }

  return writeSettings(input)
}
