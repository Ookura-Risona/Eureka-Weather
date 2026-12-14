// SkyEye/Data/PData.cs — cumulative thresholds, in table order.
export const islands = [
  ['风岛', [[30,'晴朗'], [60,'强风'], [90,'暴雨'], [100,'小雪']]],
  ['冰岛', [[10,'晴朗'], [28,'薄雾'], [46,'热浪'], [64,'小雪'], [82,'打雷'], [100,'暴雪']]],
  ['火岛', [[10,'晴朗'], [28,'热浪'], [46,'打雷'], [64,'暴雪'], [82,'妖风'], [100,'小雪']]],
  ['水岛', [[12,'晴朗'], [34,'暴雨'], [56,'妖雾'], [78,'雷雨'], [100,'小雪']]]
]
export const period = 1400000

// EorzeaWeather.CalculateTarget uses unsigned 32-bit arithmetic.
export function target(ms) {
  const slot = Math.floor(ms / period)
  const base = Math.floor(slot / 3) * 100 + (slot + 1) * 8 % 24
  const step = (base << 11) ^ base
  return ((step ^ (step >>> 8)) >>> 0) % 100
}

export function forecast(ms) {
  const roll = target(ms)
  return islands.map(([, rates]) => rates.find(([limit]) => roll < limit)[1])
}

// Each track covers two ET hours. Clip the first and last bands to the forecast.
export function daylightBands(start, count) {
  const bands = []
  const first = Math.floor(start / period) * 4
  for (let i = 0; i < count * 4; i++) {
    const hour = (first + i) % 12 * 2
    const day = hour >= 6 && hour < 18
    if (bands.at(-1)?.day === day) bands.at(-1).span++
    else bands.push({ day, span: 1 })
  }
  return bands
}
