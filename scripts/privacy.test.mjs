import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAssets } from './privacy.mjs'

const repos = [
  { name:'hidden.app-v2', nameWithOwner:'owner/hidden.app-v2', isPrivate:true, url:'https://example.org/custom-path' },
  { name:'open', nameWithOwner:'owner/open', isPrivate:false }
]
const secrets = ['synthetic-opaque-value', 'another-synthetic-value']
const scan = value => checkAssets(['clean',value],repos,secrets)
test('allows public names, unrelated substrings and aggregate values', () => {
  scan('open 142 hiddenXapp-v2 not-hidden.app-v2 hidden.app-v2-tools')
})
test('blocks standalone names, paths, URLs and escaped references without disclosing matches', () => {
  for (const value of ['HIDDEN.app-v2.', 'owner/hidden.app-v2', 'hidden.app-v2.git',
    'hidden%2Eapp-v2','hidden&#46;app-v2','hidden\\u002eapp-v2',repos[0].url]) {
    assert.throws(() => scan(value), {message:'Publication blocked: private repository reference'})
  }
})
test('blocks exact secrets, GitHub tokens and authorization headers without printing them', () => {
  for (const prefix of ['ghp_', 'gho_', 'ghu_', 'ghs_', 'ghr_', 'github_pat_', 'Bearer ', 'api_key=']) {
    assert.throws(() => scan(prefix+'x'.repeat(36)), {message:'Publication blocked: possible exposed token'})
  }
  for (const secret of secrets) assert.throws(() => scan(secret), {message:'Publication blocked: possible exposed token'})
})
test('fails closed if the inventory or a required token is missing', () => {
  assert.throws(() => checkAssets(['clean'],[],secrets), /inventory unavailable/)
  assert.throws(() => checkAssets(['clean'],repos,['']), /Missing token/)
})
