import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dataPath = resolve(root, '.data', 'portfolio.json')
const seedPath = resolve(root, 'src', 'seed.json')
const sessions = new Set()
const port = Number(process.env.PORTFOLIO_API_PORT || 5175)
const password = process.env.PORTFOLIO_ADMIN_PASSWORD || 'admin'
const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174', 'http://127.0.0.1:5174'])

async function loadContent() {
  try {
    return JSON.parse(await readFile(dataPath, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const seed = await readFile(seedPath, 'utf8')
    await mkdir(dirname(dataPath), { recursive: true })
    await writeFile(dataPath, seed, 'utf8')
    return JSON.parse(seed)
  }
}

async function readJson(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 10 * 1024 * 1024) throw new Error('Request body exceeds 10 MB.')
  }
  return JSON.parse(body || '{}')
}

function send(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

function isAdmin(request) {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '')
  return Boolean(token && sessions.has(token))
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Vary', 'Origin')
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204)
    response.end()
    return
  }

  try {
    if (request.method === 'POST' && request.url === '/api/login') {
      const body = await readJson(request)
      if (body.password !== password) return send(response, 401, { error: 'Incorrect admin password.' })
      const token = randomUUID()
      sessions.add(token)
      return send(response, 200, { token })
    }

    if (request.method === 'GET' && request.url === '/api/content') {
      const content = await loadContent()
      if (isAdmin(request)) return send(response, 200, content)
      const { messages: _messages, ...publicContent } = content
      return send(response, 200, publicContent)
    }

    if (request.method === 'PUT' && request.url === '/api/content') {
      if (!isAdmin(request)) return send(response, 401, { error: 'Admin sign-in required.' })
      const content = await readJson(request)
      if (!content.profile || !Array.isArray(content.projects) || !Array.isArray(content.skills) || !Array.isArray(content.experiences) || !Array.isArray(content.posts) || !Array.isArray(content.messages)) {
        return send(response, 400, { error: 'Portfolio content has an invalid shape.' })
      }
      const serialized = JSON.stringify(content, null, 2)
      await mkdir(dirname(dataPath), { recursive: true })
      await writeFile(dataPath, serialized, 'utf8')
      return send(response, 200, { ok: true })
    }

    if (request.method === 'POST' && request.url === '/api/messages') {
      const body = await readJson(request)
      if (typeof body.name !== 'string' || typeof body.email !== 'string' || typeof body.message !== 'string' || !body.name.trim() || !body.email.trim() || !body.message.trim()) {
        return send(response, 400, { error: 'Name, email and message are required.' })
      }
      const content = await loadContent()
      content.messages.push({
        id: randomUUID(),
        name: body.name.trim().slice(0, 100),
        email: body.email.trim().slice(0, 200),
        subject: String(body.subject || 'Portfolio inquiry').trim().slice(0, 200),
        message: body.message.trim().slice(0, 5000),
        createdAt: new Date().toISOString(),
      })
      await writeFile(dataPath, JSON.stringify(content, null, 2), 'utf8')
      return send(response, 201, { ok: true })
    }

    send(response, 404, { error: 'Not found.' })
  } catch (error) {
    console.error('Portfolio API error:', error)
    send(response, error instanceof SyntaxError ? 400 : 500, { error: error.message || 'Internal server error.' })
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Portfolio API listening at http://127.0.0.1:${port}`)
})
