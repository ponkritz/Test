const fs = require('fs')
const path = require('path')

// MOV-05: where this computer's desktop app takes its updates from — the built-in repository, or one the person
// confirmed in the app's own dialog after the Tool Owner set a new one (app-location.json). Only a GitHub repository
// (owner/name) is ever kept, and only its fixed desktop-latest release is used; the installer is still verified against
// that release's SHA-256 (desktop-update.cjs).
const repoPattern = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,100}$/
const isRepo = (value) => typeof value === 'string' && repoPattern.test(value)
// MOV-09: the repository this app was built in, from the build-info.json packed with it; '' when it names none.
const distDir = path.join(__dirname, '..', 'dist')
function builtInRepo(dir = distDir) {
  try { const { repository } = JSON.parse(fs.readFileSync(path.join(dir, 'build-info.json'), 'utf8')); return isRepo(repository) ? repository : '' } catch { return '' }
}
// '' when no repository is known: the updater then says so (desktop-update.cjs).
function releaseBaseOf(repo, builtIn = builtInRepo()) {
  const source = isRepo(repo) ? repo : builtIn
  return source ? `https://github.com/${source}/releases/download/desktop-latest/` : ''
}
const fileOf = (dir) => path.join(dir, 'update-source.json')
function readSource(dir, builtIn = builtInRepo()) {
  try { const value = JSON.parse(fs.readFileSync(fileOf(dir), 'utf8')); return isRepo(value?.repo) ? value.repo : builtIn } catch { return builtIn }
}
function writeSource(dir, repo) {
  if (!isRepo(repo)) throw new Error('Not a GitHub repository (owner/name).')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(fileOf(dir), `${JSON.stringify({ repo, at: new Date().toISOString() })}\n`)
}
module.exports = { builtInRepo, isRepo, releaseBaseOf, readSource, writeSource }
