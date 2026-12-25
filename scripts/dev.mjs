import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const viteCli = resolve(root, 'node_modules', 'vite', 'bin', 'vite.js')
const children = [
  ['public', [viteCli, '--host', '127.0.0.1', '--port', '5173', '--strictPort']],
  ['admin', [viteCli, '--mode', 'admin', '--host', '127.0.0.1', '--port', '5174', '--strictPort']],
  ['api', [resolve(root, 'server', 'index.mjs')]],
].map(([label, args]) => {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' })
  child.on('error', error => {
    console.error(`${label} process failed:`, error)
    shutdown()
  })
  child.on('exit', code => {
    if (code && code !== 0) {
      console.error(`${label} process exited with status ${code}.`)
      shutdown()
    }
  })
  return child
})

let stopping = false
function shutdown() {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode === null) child.kill()
  }
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
console.log('Public site: http://localhost:5173')
console.log('Admin CMS:   http://localhost:5174')
console.log('Admin password defaults to "admin"; set PORTFOLIO_ADMIN_PASSWORD to change it.')
