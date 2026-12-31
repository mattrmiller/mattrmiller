import { readFileSync } from 'node:fs'

// Never pass matched text, inputs or secrets to exceptions or loggers.
const tokenPattern = /gh[pousr]_[a-z0-9_]{30,}|github_pat_[a-z0-9_]{30,}|(?:authorization["']?\s*[:=]\s*["']?)?(?:bearer|basic)\s+[a-z0-9+/_.=-]{16,}|(?:access_token|api[_-]?key|auth_token|github_token)["']?\s*[:=]\s*["']?[a-z0-9+/_.=-]{12,}/i

function normalize(text) {
  return text.replace(/\\u([0-9a-f]{4})|&#x([0-9a-f]+);|&#(\d+);|%([0-9a-f]{2})/gi,
    (_, json, hex, decimal, url) => String.fromCharCode(decimal ? Number(decimal) : parseInt(json || hex || url,16)))
    .replaceAll('\\/', '/').toLowerCase()
}

export function checkAssets(contents, repositories, secrets) {
  const privateRepos = repositories.filter(r => r.isPrivate === true)
  if (!privateRepos.length) throw new Error('Private repository inventory unavailable')
  if (!secrets.length || secrets.some(s => !s)) throw new Error('Missing token for privacy check')
  const normalized = contents.map(normalize)
  for (const text of normalized) {
    if (tokenPattern.test(text) || secrets.some(secret => text.includes(secret.toLowerCase()))) {
      throw new Error('Publication blocked: possible exposed token')
    }
  }
  const published = normalized.join('\n')
  for (const repo of privateRepos) {
    const name = repo.name || repo.nameWithOwner?.split('/').pop()
    if (!name || !repo.nameWithOwner) throw new Error('Incomplete private repository inventory')
    const escaped = name.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&')
    const standalone = new RegExp('(?<![a-z0-9_.-])' + escaped + '(?:\\.git)?(?![a-z0-9_-]|\\.[a-z0-9_.-])', 'i')
    const identifiers = [repo.nameWithOwner, repo.url].filter(Boolean)
    if (standalone.test(published) || identifiers.some(id => published.includes(id.toLowerCase()))) {
      throw new Error('Publication blocked: private repository reference')
    }
  }
}

export function checkGeneratedFiles() {
  const outputs = ['stats','trophies','heatmap'].flatMap(name =>
    ['', '-dark'].map(theme => 'assets/github-'+name+theme+'.svg'))
  outputs.push('assets/github-stats.json')
  const { repositories } = JSON.parse(readFileSync('.github-profile-stats/raw.json'))
  checkAssets(outputs.map(path => readFileSync(path,'utf8')), repositories,
    [process.env.ACCESS_TOKEN, process.env.GITHUB_TOKEN])
  console.log('Privacy check passed for all seven generated assets')
}
