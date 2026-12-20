import { beforeEach, expect, it, vi } from 'vitest'

const fakes = vi.hoisted(() => ({
  getUser: vi.fn(),
  verifyRequestOrigin: vi.fn(),
  getDb: vi.fn(),
}))
vi.mock('@netlify/identity', () => ({
  getUser: fakes.getUser,
  verifyRequestOrigin: fakes.verifyRequestOrigin,
}))
vi.mock('../../db/index', () => ({ getDb: fakes.getDb }))

import { academyApi } from './academy.server'

const url = 'https://academy.example/api/academy'

beforeEach(() => {
  vi.resetAllMocks()
})

it('recusa requisições sem sessão e não acessa o banco', async () => {
  fakes.getUser.mockResolvedValue(null)
  const result = await academyApi(new Request(url))
  expect(result.status).toBe(401)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(fakes.getDb).not.toHaveBeenCalled()
})

it('bloqueia a escrita financeira de um professor antes de consultar o banco', async () => {
  fakes.getUser.mockResolvedValue({ id: 'teacher', roles: ['professor'] })
  const result = await academyApi(
    new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'entry',
        studentId: null,
        description: 'Mensalidade',
        kind: 'income',
        category: 'Mensalidade',
        cents: 20000,
        dueOn: '2026-12-15',
        settledOn: null,
        status: 'open',
      }),
    }),
  )
  expect(result.status).toBe(403)
  expect(fakes.getDb).not.toHaveBeenCalled()
})
