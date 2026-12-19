import { formatLocalTime } from './time.js'
import { islands, forecast, period, daylightBands } from './weather.js'

const $ = selector => document.querySelector(selector)
const scroll = $('.scroll')
const modes = document.querySelectorAll('.switch button')
const paths = {
  强风:'M2 8h12a3 3 0 1 0-3-3M1 12h19a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3',
  暴雪:'M12 1v22M8 4l4 3 4-3M8 20l4-3 4 3M2 6l20 12M2 18L22 6M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4',
  薄雾:'M6 5h14M2 10h14M9 15h13M3 20h14',
  热浪:'M5 21C-2 13 12 10 5 3M12 21C5 13 19 10 12 3M19 21C12 13 26 10 19 3',
  打雷:'M14 1L4 14h7l-1 9 10-14h-7z',
  小雪:'M12 2v20M3 7l18 10M3 17L21 7M10 4l2 2 2-2M10 20l2-2 2 2',
  晴朗:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  妖风:'M3 8q4-4 9 0t9 0M3 13q4-4 9 0t9 0M3 18q4-4 9 0t9 0',
  妖雾:'M3 7h10m4 0h4M1 12h5m4 0h12M4 17h9m4 0h3',
  火:'M12 22Q1 20 6 8l3 4Q13 7 12 2Q29 19 12 22Z',
  水:'M12 2Q-3 21 12 22Q27 21 12 2Z'
}
const cloud = 'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7'
paths.暴雨 = cloud + 'M7 17l-2 4m8-4-2 4m8-4-2 4'
paths.雷雨 = cloud + 'M13 11l-4 6h6l-4 6'
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
const symbols = ['强风','暴雪','火','水']
const theme = $('#theme')
function applyTheme(light) {
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  $('meta[name="theme-color"]').content = light ? '#e9edf1' : '#090f1d'
  theme.title = light ? '切换到深色模式' : '切换到浅色模式'
  theme.setAttribute('aria-label', theme.title)
  theme.innerHTML = light
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z"/></svg>'
    : icon('晴朗')
}
function remember(key, value) {
  try { localStorage.setItem(key, value) } catch { /* Session-only in restricted browsers. */ }
}
applyTheme(document.documentElement.dataset.theme === 'light')
theme.onclick = () => {
  applyTheme(document.documentElement.dataset.theme !== 'light')
  remember('eureka.theme', document.documentElement.dataset.theme)
}

const defaults = new Set(['风岛强风','冰岛薄雾','冰岛暴雪','火岛暴雪','火岛热浪','水岛小雪'])
let showSeconds = true
try { showSeconds = localStorage.getItem('eureka.seconds') !== 'false' } catch {}
let highlights = defaults
try {
  const saved = JSON.parse(localStorage.getItem('eureka.highlights'))
  if (Array.isArray(saved)) highlights = new Set(saved)
} catch {}
const dialog = $('dialog')
$('#choices').innerHTML = islands.map(([island, rates]) => `
  <fieldset><legend>${island}</legend>
    ${rates.map(([, name]) => `<label>
      <input type="checkbox" value="${island + name}">${icon(name)}${name}
    </label>`).join('')}
  </fieldset>`).join('')
const boxes = [...$('#choices').querySelectorAll('input')]
function checkChoices(selection) {
  for (const box of boxes) box.checked = selection.has(box.value)
}
const historyToggle = $('#history')
const historyInput = $('#history-count')
let historyCount = 6
let past = 0
let positionCurrent = true
try {
  const saved = Number(localStorage.getItem('eureka.historyCount'))
  if (Number.isInteger(saved) && saved >= 1 && saved <= +historyInput.max) historyCount = saved
  if (localStorage.getItem('eureka.history') === 'true') past = historyCount
} catch {}
function syncHistoryField() {
  $('#history-field').hidden = historyInput.disabled = !historyToggle.checked
}
historyToggle.checked = past > 0
historyInput.value = historyCount
syncHistoryField()
historyToggle.onchange = () => {
  syncHistoryField()
  remember('eureka.history', String(historyToggle.checked))
  setHistory()
}
function setHistory() {
  past = historyToggle.checked ? historyCount : 0
  positionCurrent = true
  start = undefined
  update()
}
$('#settings').onclick = () => {
  checkChoices(highlights)
  $('#seconds').checked = showSeconds
  dialog.showModal()
}
$('#all').onclick = () => boxes.forEach(box => box.checked = true)
$('#none').onclick = () => checkChoices(new Set())
$('#defaults').onclick = () => checkChoices(defaults)
$('#cancel').onclick = () => dialog.close()
$('form').onsubmit = () => {
  showSeconds = $('#seconds').checked
  remember('eureka.seconds', String(showSeconds))
  highlights = new Set(boxes.filter(box => box.checked).map(box => box.value))
  remember('eureka.highlights', JSON.stringify([...highlights]))
  start = undefined
  update()
}

const count = $('#count')
let size = count.valueAsNumber
let start, absolute = false
try { absolute = localStorage.getItem('eureka.timeMode') === 'local' } catch {}
function syncModeButtons() {
  modes.forEach((button, index) => button.setAttribute('aria-pressed', index === Number(absolute)))
}
syncModeButtons()
function daylightRow(firstTime, total) {
  const bands = daylightBands(firstTime, total).map(({day, span}) => {
    const label = day ? '白天' : '黑夜'
    const range = day ? '6:00–18:00' : '18:00–6:00'
    const title = label + ' ' + range
    const text = span === 1 ? (day ? '日' : '夜') : span === 6 ? title : label
    return `<span class="${day ? 'day' : 'night'}" style="grid-column:span ${span}"
      title="${title}" aria-label="${title}">${text}</span>`
  })
  return `<tr><th>昼夜</th><td colspan="${total}"><section class="bands"
    style="grid-template-columns:repeat(${total * 4}, minmax(0,1fr))">${bands.join('')}</section></td></tr>`
}
function draw(now) {
  start = Math.floor(now / period) * period
  const firstTime = start - past * period
  const total = past + size
  const columns = Array.from({length:total}, (_, i) => forecast(firstTime + i * period))
  // One Eorzean day spans three weather periods, beginning at midnight.
  const hours = columns.map((_, i) => `<th>${(firstTime / period + i) % 3 * 8}:00</th>`)
  $('thead').innerHTML = `
    <tr><th>本地时间</th>${'<th></th>'.repeat(past)}<th>当前</th>${'<th></th>'.repeat(size - 1)}</tr>
    <tr><th>艾欧泽亚时间</th>${hours.join('')}</tr>
    ${daylightRow(firstTime, total)}`
  const headers = $('thead tr').cells
  for (let i = 1; i < headers.length; i++) {
    const time = new Date(firstTime + (i - 1) * period)
    headers[i].title = time.toLocaleDateString() + ' ' + clock(time)
    if (absolute && i !== past + 1) headers[i].textContent = clock(time)
  }
  $('tbody').innerHTML = islands.map(([island], row) => {
    const cells = columns.map(column => {
      const name = column[row]
      const selected = highlights.has(island + name)
      return `<td><div ${selected ? 'class="highlight" style="color:var(--'+name+')"' : ''}>${icon(name)}${name}</div></td>`
    })
    return `<tr><th scope="row"><div>${icon(symbols[row])}${island}</div></th>${cells.join('')}</tr>`
  }).join('')
  for (const row of $('table').rows) {
    if (row.cells.length === total + 1 && !row.querySelector('[colspan]')) {
      for (let i = 1; i <= past; i++) row.cells[i].classList.add('past')
      row.cells[past + 1].classList.add('current')
    }
  }
  currentCells = document.querySelectorAll('tr>.current')
  lastPixel = -1
  measureColumns()
  if (positionCurrent) {
    scroll.scrollLeft = Math.max(0, past - 1) * columnWidth
    positionCurrent = false
    navigation()
  }
}
const clock = date => formatLocalTime(date, showSeconds)
function duration(ms) {
  const s = Math.ceil(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':')
}
function update() {
  const now = Date.now()
  if (start !== Math.floor(now / period) * period) draw(now)
  const local = clock(new Date(now))
  if ($('#local').textContent !== local) $('#local').textContent = local
  const et = new Date(now % 4200000 * 144 / 7).toISOString().slice(11,16)
  if ($('#et').textContent !== et) $('#et').textContent = et
  $('#remaining').textContent = duration(start + period - now).slice(3)
  paintTime(now)
  refreshCountdowns(now)
}

// Quantize to CSS pixels and limit style changes to the six current cells.
let currentCells, lastPixel, columnWidth, visibleWidth
function paintTime(now) {
  if (!currentCells) return
  const pixel = Math.floor((now - start) / period * (columnWidth - 1))
  if (pixel === lastPixel) return
  lastPixel = pixel
  for (const cell of currentCells) cell.style.setProperty('--elapsed', pixel + 'px')
}
const table = $('table')
function goCurrent() {
  scroll.scrollLeft = past * columnWidth
  navigation()
  refreshCountdowns(Date.now())
}
$('#today').onclick = goCurrent

function measureColumns() {
  const headers = $('thead tr')?.cells
  if (!headers) return
  columnWidth = headers[1].getBoundingClientRect().width
  visibleWidth = scroll.clientWidth - headers[0].getBoundingClientRect().width
  // Leave room to align the current column even with a single forecast.
  table.style.marginRight = (past ? Math.max(0, visibleWidth - size * columnWidth) : 0) + 'px'
  navigation()
}
function refreshCountdowns(now) {
  if (absolute || document.hidden || !columnWidth) return
  // Exclude the sticky region label, include partly visible forecast columns.
  const left = Math.max(0, scroll.scrollLeft)
  const first = Math.floor(left / columnWidth) + 1
  const last = Math.min(size + past, Math.ceil((left + visibleWidth) / columnWidth))
  const headers = $('thead tr').cells
  for (let i = first; i <= last; i++) {
    const offset = i - 1 - past
    if (offset === 0) continue
    const delta = start + offset * period - now
    const remaining = offset < 0 ? '−' + duration(Math.floor(-delta / 1000) * 1000) : duration(delta)
    const text = showSeconds ? remaining : remaining.slice(0, -3)
    if (headers[i].textContent !== text) headers[i].textContent = text
  }
}
function navigation() {
  $('#back').disabled = scroll.scrollLeft < 1
  $('#next').disabled = scroll.scrollLeft + scroll.clientWidth >= scroll.scrollWidth - 1
}
for (const [id, direction] of [['#back',-1],['#next',1]]) {
  $(id).onclick = () => scroll.scrollBy({left:direction * (scroll.clientWidth - $('th').offsetWidth), behavior:'smooth'})
}
scroll.onscroll = () => {
  navigation()
  refreshCountdowns(Date.now())
}
window.onresize = () => {
  measureColumns()
  paintTime(Date.now())
  refreshCountdowns(Date.now())
}
modes.forEach((button,index) => button.onclick = () => {
  absolute = !!index
  start = undefined
  remember('eureka.timeMode', absolute ? 'local' : 'countdown')
  syncModeButtons()
  update()
})
function bindCount(input, getValue, apply) {
  function commit() {
    const value = input.valueAsNumber
    const next = Number.isFinite(value)
      ? Math.max(+input.min, Math.min(+input.max, Math.round(value)))
      : getValue()
    input.value = next
    if (getValue() !== next) apply(next)
  }
  input.onblur = input.onchange = commit
  input.onkeydown = event => {
    if (event.key === 'Enter') input.blur()
  }
}
bindCount(count, () => size, next => {
  size = next
  start = undefined
  update()
})
bindCount(historyInput, () => historyCount, next => {
  historyCount = next
  remember('eureka.historyCount', String(next))
  setHistory()
})
let timer
function syncTimer() {
  clearInterval(timer)
  if (document.hidden) return
  update()
  timer = setInterval(update, 1000)
}
document.addEventListener('visibilitychange', syncTimer)
syncTimer()
