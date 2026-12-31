async function showActivity(card) {
  const response = await fetch(new URL('github-stats.json', card.src))
  if (!response.ok) return
  const { years, days } = await response.json()
  const panel = document.createElement('section')
  panel.innerHTML = `
    <label>Contribution year <select></select></label>
    <strong style="margin-left:1em"></strong>
    <div style="overflow:auto;padding:12px 0">
      <div class="calendar" style="display:grid;grid-template-rows:repeat(7,11px);grid-auto-columns:11px;gap:2px"></div>
    </div>
    <p aria-live="polite" style="font-size:14px"></p>`
  const select = panel.querySelector('select')
  const grid = panel.querySelector('.calendar')
  const detail = panel.querySelector('p')
  for (const [year] of years.reverse()) select.add(new Option(year, year))
  function draw() {
    const year = select.value
    panel.querySelector('strong').textContent =
      years.find(([y]) => y === year)[1].toLocaleString() + ' contributions'
    grid.replaceChildren()
    detail.textContent = 'Darker squares mean more contributions. Select a day for its count.'
    const start = Date.UTC(Number(year), 0, 1)
    const offset = new Date(start).getUTCDay()
    for (let i = 0; i < 366; i++) {
      const date = new Date(start + i * 86400000).toISOString().slice(0, 10)
      if (!date.startsWith(year)) break
      const n = days[date]
      const cell = document.createElement('button')
      cell.type = 'button'
      const color = n == null ? 'transparent' : n === 0 ? '#e3e9ee' :
        n < 4 ? '#8adbc2' : n < 9 ? '#32ac91' : n < 16 ? '#137765' : '#08453e'
      cell.style.cssText = `grid-row:${1+(i+offset)%7};grid-column:${1+Math.floor((i+offset)/7)};background:${color};border:0;border-radius:2px;padding:0;cursor:pointer`
      cell.disabled = n == null
      cell.title = date + ' · ' + (n == null ? 'No data' : n + ' contributions')
      cell.setAttribute('aria-label', cell.title)
      cell.onclick = cell.onmouseenter = cell.onfocus = () => { detail.textContent = cell.title }
      grid.append(cell)
    }
  }
  select.onchange = draw
  draw()
  const anchor = card.closest('p') || card.closest('picture') || card
  // Retain the static README calendar until interactive data is ready.
  const fallback = document.querySelector('img[src$="github-heatmap.svg"]')
  if (fallback) (fallback.closest('p') || fallback.closest('picture') || fallback).replaceWith(panel)
  else anchor.after(panel)
}
const card = document.querySelector('img[src$="github-stats.svg"]')
if (card) showActivity(card).catch(console.warn)
