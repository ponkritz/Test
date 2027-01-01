import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { appLocationProblem, desktopDownloadsFor, emptyAppLocation, hasMoved, isRepo, parseAppLocation, repositoryOfBuild, safeWebUrl, serializeAppLocation } from '../src/appLocation.ts'

const require = createRequire(import.meta.url)
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('MOV-01, MOV-02: app-location.json is read strictly — https addresses and GitHub owner/name only; written and read back (TC-MOV-01)', () => {
  const text = serializeAppLocation({ webUrl: 'https://new-owner.github.io/DemandPlanning/', repo: 'new-owner/DemandPlanning', by: 'Tina Owner', at: '2026-12-18T10:00:00Z' })
  assert.deepEqual(parseAppLocation(text), { webUrl: 'https://new-owner.github.io/DemandPlanning/', repo: 'new-owner/DemandPlanning', by: 'Tina Owner', at: '2026-12-18T10:00:00Z' })
  const bad = parseAppLocation(JSON.stringify({ schema: 1, kind: 'app-location', webUrl: 'javascript:alert(1)', repo: '../../evil', by: 'x@example.com', at: 'soon' }))
  assert.deepEqual(bad, { webUrl: '', repo: '', by: '', at: '' }, 'anything else is ignored: no notice, no new source')
  assert.throws(() => parseAppLocation('{"schema":2}'), /not an app location file/)
  assert.equal(safeWebUrl('http://old.example.com/'), '', 'https only')
  assert.equal(safeWebUrl('https://user:pw@example.com/'), '', 'no user name or password')
  for (const repo of ['old-owner/Test', 'new-owner/Demand.Planning_2']) assert.equal(isRepo(repo), true, repo)
  for (const repo of ['owner', 'owner/..', '-owner/x', 'own--er/x', 'owner/x/y', 'https://github.com/a/b']) assert.equal(isRepo(repo), false, repo)
  assert.match(appLocationProblem({ webUrl: 'ftp://x', repo: '' }), /https/)
  assert.match(appLocationProblem({ webUrl: '', repo: 'not a repo' }), /owner\/name/)
  assert.equal(appLocationProblem({ webUrl: '', repo: '' }), '')
})

test('MOV-03, MOV-04: the notice shows away from the new address; the desktop links follow the repository, else the built-in one (TC-MOV-01)', () => {
  const moved = { ...emptyAppLocation(), webUrl: 'https://new-owner.github.io/DemandPlanning/' }
  assert.equal(hasMoved(emptyAppLocation(), 'https://old-owner.github.io/Test/'), false, 'not moved: no notice')
  assert.equal(hasMoved(moved, 'https://old-owner.github.io/Test/'), true, 'the old address')
  assert.equal(hasMoved(moved, 'https://new-owner.github.io/DemandPlanning/'), false, 'the new address itself')
  assert.equal(hasMoved(moved, 'https://new-owner.github.io/DemandPlanning/index.html'), false)
  assert.equal(hasMoved(moved, 'file:///C:/app/dist/index.html'), true, 'the desktop app')
  assert.equal(desktopDownloadsFor('', 'old-owner/Test').windows, 'https://github.com/old-owner/Test/releases/download/desktop-latest/Demand-Planning-Hub-Setup.exe', 'today: the built-in repository')
  assert.equal(desktopDownloadsFor('new-owner/DemandPlanning').mac, 'https://github.com/new-owner/DemandPlanning/releases/download/desktop-latest/Demand-Planning-Hub-mac.dmg')
  assert.equal(desktopDownloadsFor('../x', 'old-owner/Test').checksums, 'https://github.com/old-owner/Test/releases/tag/desktop-latest', 'never anything but a GitHub owner/name')
})

test('MOV-05, MOV-06: the desktop updater keeps the fixed desktop-latest release and its SHA-256; a new repository only with the repository switch and the person\'s own confirmation (TC-MOV-02)', () => {
  const source = require('../electron/update-source.cjs')
  assert.equal(source.releaseBaseOf('', 'old-owner/Test'), 'https://github.com/old-owner/Test/releases/download/desktop-latest/')
  assert.equal(source.releaseBaseOf('new-owner/DemandPlanning'), 'https://github.com/new-owner/DemandPlanning/releases/download/desktop-latest/')
  assert.equal(source.releaseBaseOf('https://evil.example/', 'old-owner/Test'), 'https://github.com/old-owner/Test/releases/download/desktop-latest/')
  assert.throws(() => source.writeSource('/tmp', 'not/a/repo'), /Not a GitHub repository/)
  const main = read('electron/main.cjs')
  assert.match(main, /if \(!updateSourceChangeAllowed\(\)\) return \{ source: readSource\(dir\), changed: false, disabled: true \}/, 'off unless the build allows it')
  assert.match(main, /allowUpdateSourceChange === true/)
  assert.match(main, /dialog\.showMessageBox\(window, \{/, 'the person confirms in the desktop app\'s own dialog')
  assert.match(main, /const updateSource = \(\) => updateSourceChangeAllowed\(\) \? readSource\(app\.getPath\('userData'\)\) : builtInRepo\(\)/)
  assert.match(read('electron/desktop-update.cjs'), /verifies its SHA-256 against latest\.json/)
  assert.match(read('vite.config.ts'), /allowUpdateSourceChange: process\.env\.ALLOW_UPDATE_SOURCE_CHANGE === 'true'/)
  assert.match(read('.github/workflows/build-and-deploy.yml'), /ALLOW_UPDATE_SOURCE_CHANGE: \$\{\{ vars\.ALLOW_UPDATE_SOURCE_CHANGE \}\}/)
  assert.match(read('src/useGitSharedFiles.ts'), /assertCanSetAppLocation\(\)/, 'the Tool Owner only')
})

test('MOV-09: a build takes its repository from GitHub or its Git remote; without one there is no download link and no update (TC-MOV-06)', async () => {
  assert.equal(repositoryOfBuild('new-owner/DemandPlanning', 'https://github.com/old-owner/Test'), 'new-owner/DemandPlanning', 'GitHub Actions says where it builds')
  for (const remote of ['https://github.com/old-owner/Test', 'https://github.com/old-owner/Test.git\n', 'https://token@github.com/old-owner/Test.git', 'git@github.com:old-owner/Test.git', 'ssh://git@github.com/old-owner/Test'])
    assert.equal(repositoryOfBuild(undefined, remote), 'old-owner/Test', remote)
  for (const remote of ['', '/home/me/copy.bundle', 'https://example.com/old-owner/Test', 'https://github.com.example.com/old-owner/Test', 'https://github.com/old-owner'])
    assert.equal(repositoryOfBuild('not a repository', remote), '', remote)
  assert.equal(desktopDownloadsFor('', ''), null)
  const { builtInRepo, releaseBaseOf, readSource } = require('../electron/update-source.cjs'), { checkForUpdate, downloadUpdate } = require('../electron/desktop-update.cjs')
  const dir = mkdtempSync(join(tmpdir(), 'dph-repository-'))
  assert.equal(builtInRepo(dir), '', 'no build-info.json')
  writeFileSync(join(dir, 'build-info.json'), JSON.stringify({ repository: '../evil' }))
  assert.equal(builtInRepo(dir), '', 'not a repository')
  writeFileSync(join(dir, 'build-info.json'), JSON.stringify({ repository: 'new-owner/DemandPlanning' }))
  assert.equal(builtInRepo(dir), 'new-owner/DemandPlanning')
  assert.equal(readSource(dir, builtInRepo(dir)), 'new-owner/DemandPlanning', 'the source of a computer that confirmed no other')
  assert.equal(releaseBaseOf('', ''), '')
  const never = async () => { throw new Error('fetched') }
  await assert.rejects(checkForUpdate(never, dir, 'win32', ''), /does not know where its updates are published/)
  await assert.rejects(downloadUpdate(never, dir, dir, undefined, 'win32', ''), /does not know where its updates are published/)
  assert.match(read('vite.config.ts'), /repositoryOfBuild\(process\.env\.GITHUB_REPOSITORY, remote\)/)
})
