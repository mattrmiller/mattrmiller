import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const raw = JSON.parse(readFileSync('.github-profile-stats/raw.json'))
const { readmeSummary: s, timeline } = raw.presentation
assert.equal(s.username, 'mattrmiller')
assert.equal(raw.profileContributions.completeness.complete, true, 'Missing contribution years')
const count = n => {
  assert(Number.isSafeInteger(n) && n >= 0)
  return n
}
const years = timeline.map(({period, contributions}) => {
  assert.match(period, /^\d{4}$/)
  return [period, count(contributions)]
}).sort(([a], [b]) => a.localeCompare(b))
const days = {}
for (const week of raw.profileContributions.contributionCalendar.weeks) {
  for (const {date, contributionCount} of week.contributionDays) {
    assert.match(date, /^\d{4}-\d\d-\d\d$/)
    days[date] = count(contributionCount)
  }
}
assert(years.length && Object.keys(days).length)
const languages = s.topLanguages.slice(0, 5).map(({languageName, percentage}) => {
  assert(typeof languageName === 'string' && Number.isFinite(percentage) && percentage >= 0 && percentage <= 100)
  return [languageName, percentage]
})
const metrics = [
  ['Contributions', count(s.totalContributions)], ['Current streak', count(s.currentStreak)],
  ['Best streak', count(s.longestStreak)], ['Stars', count(s.starsReceived)], ['Forks', count(s.forksReceived)]
]
const updated = new Date(s.refreshedAt).toISOString().slice(0,10)
const escape = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label = (x,y,value,size=14,color='#b9c6da') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}">${escape(value)}</text>`
const rect = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}"/>`
const svg = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 372" width="760" height="372" font-family="system-ui, sans-serif">
<title>Matt Miller · GitHub activity</title>
<rect width="760" height="372" rx="16" fill="#172131"/>`,
label(28,38,'@mattrmiller   /   GitHub activity',19,'#f4f7ff'), label(575,37,'Updated '+updated),
rect(28,55,704,1,'#344257')]
metrics.forEach(([name,n],i) => {
  const x = [28,207,377,536,650][i]
  svg.push(label(x,98,n.toLocaleString('en-US')+(i===1||i===2?'d':''),26,'#78e3ce'),label(x,121,name))
})
svg.push(label(28,168,'Annual contributions',16,'#fff'),label(406,168,'Top languages by code size',16,'#fff'))
const recent = years.slice(-6)
const max = Math.max(1,...recent.map(row=>row[1]))
recent.forEach(([year,n],i) => {
  const x = 29+59*i, h = Math.round(116*n/max)
  svg.push(rect(x,319-h,43,h,'#78e3ce'),label(x,311-h,n.toLocaleString('en-US'),12),label(x,342,year,13))
})
languages.forEach(([name,p],i) => {
  const y = 199+36*i
  svg.push(label(406,y,name.length>23?name.slice(0,22)+'…':name),label(671,y,p+'%'),
    rect(406,y+7,326,5,'#344257'),rect(406,y+7,3.26*p,5,'#a6b9ff'))
})
svg.push('</svg>')
writeFileSync('assets/github-stats.svg',svg.join('\n')+'\n')
writeFileSync('assets/github-stats.json',JSON.stringify({updated,metrics,languages,years,days})+'\n')
