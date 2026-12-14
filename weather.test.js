import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast, target, period, daylightBands} from './public/weather.js'

test('四岛顺序、概率边界和换天气时刻', () => {
  assert.deepEqual(forecast(period - 1), ['强风','小雪','暴雪','雷雨'])
  assert.deepEqual(forecast(period), ['晴朗','薄雾','热浪','暴雨'])
  assert.deepEqual(forecast(2 * period), Array(4).fill('晴朗'))
  assert.deepEqual(forecast(3 * period), ['暴雨','打雷','妖风','雷雨'])
})

test('与 C# 的无符号 32 位运算一致', () => {
  for (let t = 1797200000000; t < 1799800000000; t += 175000) {
    const seconds = BigInt(Math.floor(t / 1000))
    const bell = seconds / 175n
    const base = seconds / 4200n * 100n + (bell + 8n - bell % 8n) % 24n
    const step = BigInt.asUintN(32, (base << 11n) ^ base)
    assert.equal(target(t), Number(((step >> 8n) ^ step) % 100n))
  }
})

test('昼夜在 ET 6 点和 18 点切换，跨过午夜连续显示', () => {
  for (const offset of [0,1,2]) {
    for (const count of [1,2,30,240]) {
      const bands = daylightBands(offset * period, count)
      const slots = bands.flatMap(({span,day}) => Array(span).fill(day))
      assert.equal(slots.length, count * 4)
      for (const [i, day] of slots.entries()) {
        const hour = (offset * 8 + i * 2) % 24
        assert.equal(day, hour >= 6 && hour < 18)
      }
      assert.ok(bands.slice(1,-1).every(b => b.span === 6))
    }
  }
})
