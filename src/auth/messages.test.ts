import { expect, test } from 'vitest'
import { authMessage, linkProblem } from './messages'

test('explains known problems and passes on unknown ones', () => {
  expect(authMessage({ code: 'invalid_credentials', message: 'x' })).toMatch(/don’t match/)
  expect(authMessage({ code: 'new_code', message: 'Something odd' })).toBe('That didn’t work: Something odd')
})

test('spots an expired email link', () => {
  expect(linkProblem('#error=access_denied&error_code=otp_expired')).toMatch(/expired/)
  expect(linkProblem('')).toBe('')
})
