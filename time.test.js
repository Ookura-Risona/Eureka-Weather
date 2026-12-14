import test from 'node:test'
import assert from 'node:assert/strict'
import { formatLocalTime } from './public/time.js'

test('本地时间可切换秒数，小时和分钟补零', () => {
  const date = new Date(2026, 11, 14, 8, 3, 5)
  assert.equal(formatLocalTime(date, true), '08:03:05')
  assert.equal(formatLocalTime(date, false), '08:03')
})
