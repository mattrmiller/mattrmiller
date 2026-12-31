import { renderHeatmap } from './heatmap.mjs'
import { renderCards } from './cards.mjs'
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
const includesPrivate = raw.repositories.some(repo => repo.isPrivate === true)
if (!includesPrivate) console.warn('::warning::No private repositories returned. Check ACCESS_TOKEN access.')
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

const summary = {updated,metrics,languages,years,days}
renderCards(summary, trophies, includesPrivate)
renderHeatmap(summary)
writeFileSync('assets/github-stats.json',JSON.stringify(summary)+'\n')
console.log('Private repositories included:', includesPrivate)

// Check the exact public outputs without printing sensitive values on failure.
const outputs = ['stats','trophies','heatmap'].flatMap(name =>
  ['', '-dark'].map(theme => 'assets/github-'+name+theme+'.svg'))
outputs.push('assets/github-stats.json')
const published = outputs.map(path => readFileSync(path,'utf8')).join('\n').toLowerCase()
for (const repo of raw.repositories.filter(r => r.isPrivate)) {
  for (const id of [repo.nameWithOwner, repo.url].filter(Boolean)) {
    assert(!published.includes(id.toLowerCase()), 'Private repository reference in generated files')
  }
}
console.log('Public asset privacy check passed')
