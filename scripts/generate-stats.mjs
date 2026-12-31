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
const includesPrivate = raw.repositories.some(repo => repo.isPrivate === true)
if (!includesPrivate) console.warn('::warning::No private repositories returned. Check ACCESS_TOKEN access.')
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
svg.push(label(406,360,includesPrivate ? 'Includes private repositories' : 'Public repository metrics only',12),'</svg>')
writeFileSync('assets/github-stats.svg',svg.join('\n')+'\n')
writeFileSync('assets/github-stats.json',JSON.stringify({updated,metrics,languages,years,days})+'\n')

// Apply github.com/ryo-ma/github-profile-trophy thresholds to collector totals.
const owned = raw.repositories.filter(repo => repo.sources.includes('owned'))
const ranks = ['SSS','SS','S','AAA','AA','A','B','C']
const activity = [1000,500,200,100,50,20,10,1]
const trophies = []
function award(title, score, thresholds) {
  const rank = ranks[thresholds.findIndex(min => count(score) >= min)]
  if (rank) trophies.push([title, rank])
}
award('Commits', raw.totalCommits, [4000,2000,1000,500,200,100,10,1])
award('Reviews', raw.totalPullRequestReviews, [70,57,45,30,20,8,3,1])
award('Pull requests', raw.totalPullRequests, activity)
award('Issues', raw.openIssues + raw.closedIssues, activity)
award('Stars', s.starsReceived, [2000,700,200,100,50,30,10,1])
award('Followers', raw.followers, [1000,400,200,100,50,20,10,1])
award('Repositories', owned.length, [50,45,40,35,30,20,10,1])
const age = Date.parse(s.refreshedAt) - Date.parse(raw.createdAt)
award('Experience', Math.floor(age / 8640000000), [70,55,40,28,18,11,6,2])
if (age >= 3652 * 86400000) trophies.push(['Long-time user','★'])
if (new Set(owned.flatMap(repo => repo.languages.map(l => l.languageName))).size >= 10)
  trophies.push(['Multilingual','★'])

const height = 56 + Math.ceil(trophies.length / 5) * 104
const awards = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${height}" width="760" height="${height}" font-family="system-ui,sans-serif">
<title>${trophies.map(t => t.join(' ')).join(', ')}</title>
<rect width="760" height="${height}" rx="16" fill="#172131"/>`,
  label(22,30,'Profile trophy ranks',17,'#f4f7ff'),
  label(523,29,'Based on collected totals',14)]
trophies.forEach(([title, rank], i) => {
  const x = 84 + (i % 5) * 148, y = 74 + Math.floor(i / 5) * 104
  const color = rank === '★' ? '#ffd580' : rank.startsWith('S') ? '#78e3ce' : '#a6b9ff'
  awards.push(`<g transform="translate(${x} ${y})" text-anchor="middle">
    <path d="M-27 -20 H27 V3 L0 22 L-27 3 Z" fill="#23354a" stroke="${color}" stroke-width="2"/>
    ${label(0,4,rank,19,color)}${label(0,47,title,14,'#f4f7ff')}</g>`)
})
writeFileSync('assets/github-trophies.svg',awards.join('\n')+'\n</svg>\n')
