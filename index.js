import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/**
 * Host half of the session manager. It owns the two things the browser cannot
 * do: archive/unarchive through the workspace registry, and the irreversible
 * delete of a session log on disk. The Client half drives it over one
 * loopback-only JSON route.
 */

export const inject = ['webServer', 'workspaceRegistry', 'agents']

/** Session ids are branded strings; only these characters can reach the filesystem. */
const SAFE_ID = /^[A-Za-z0-9._~-]{1,200}$/

function harnessHome() {
	const fromEnv = process.env.DSH_HOME
	return fromEnv !== undefined && fromEnv.trim() !== '' ? fromEnv : join(homedir(), '.dsh')
}

/** Same escaping the session store applies before using an id as one path segment. */
function encodeSegment(raw) {
	if (raw === '.') return '~002E'
	if (raw === '..') return '~002E~002E'
	let out = ''
	for (let i = 0; i < raw.length; i++) {
		const ch = raw[i]
		out += ch !== '~' && /^[A-Za-z0-9._-]$/.test(ch)
			? ch
			: '~' + raw.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')
	}
	return out
}

/** Every project directory that holds a directory for this session id. */
function sessionDirs(root, id) {
	if (!existsSync(root)) return []
	const segment = encodeSegment(id)
	return readdirSync(root, { withFileTypes: true })
		.filter(entry => entry.isDirectory())
		.map(entry => join(root, entry.name, segment))
		.filter(existsSync)
}

function logBytes(dir) {
	let total = 0
	for (const name of readdirSync(dir)) {
		try {
			const stat = statSync(join(dir, name))
			if (stat.isFile()) total += stat.size
		} catch {
			// A racing writer must not fail the listing.
		}
	}
	return total
}

/** Accept only same-origin requests from this machine, so a web page cannot drive the route. */
function sameOriginLoopback(req) {
	const host = String(req.headers.host ?? '')
	const hostname = host.replace(/:\d+$/u, '')
	if (hostname !== '127.0.0.1' && hostname !== 'localhost' && hostname !== '[::1]') return false
	const origin = req.headers.origin
	if (origin === undefined) return true
	try {
		return new URL(origin).host === host
	} catch {
		return false
	}
}

function readJson(req) {
	return new Promise((resolve, reject) => {
		const chunks = []
		let size = 0
		req.on('data', (chunk) => {
			size += chunk.length
			if (size > 1_000_000) {
				reject(new Error('payload too large'))
				req.destroy()
				return
			}
			chunks.push(chunk)
		})
		req.on('end', () => {
			try {
				resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
			} catch (error) {
				reject(error)
			}
		})
		req.on('error', reject)
	})
}

export function apply(ctx, config) {
	const maxBatch = Number(config?.maxBatch) > 0 ? Number(config.maxBatch) : 200
	const sessionsRoot = join(harnessHome(), 'sessions')
	const cacheRoot = join(harnessHome(), 'storages', 'session_projcache', 'sessions')

	/**
	 * Archive one session without stopping its work. Stopping is the caller's
	 * explicit decision, never a side effect of a batch archive, so a running
	 * session comes back as `running` and the UI names it.
	 */
	const archiveOne = async (id) => {
		if (!SAFE_ID.test(id)) return { id, ok: false, reason: 'invalid' }
		try {
			await ctx.workspaceRegistry.archiveSession(id)
			return { id, ok: true }
		} catch (error) {
			const name = String(error?.name ?? '')
			if (name === 'WorkspaceActiveSessionError') return { id, ok: false, reason: 'running' }
			if (name === 'WorkspaceUnknownSessionError') return { id, ok: false, reason: 'missing' }
			return { id, ok: false, reason: String(error?.message ?? name) }
		}
	}

	const unarchiveOne = async (id) => {
		if (!SAFE_ID.test(id)) return { id, ok: false, reason: 'invalid' }
		try {
			await ctx.workspaceRegistry.unarchiveSession(id)
			return { id, ok: true }
		} catch (error) {
			return { id, ok: false, reason: String(error?.name ?? error?.message ?? error) }
		}
	}

	/**
	 * Whether an Agent is mid-turn right now. Being registered is not the same
	 * thing: the web client resumes an Agent as soon as a conversation is
	 * opened and keeps it registered while it sits idle, so presence alone
	 * refused every delete after one look at the session.
	 */
	const isRunning = (agent) => {
		if (agent === undefined) return false
		const status = typeof agent.status === 'function' ? agent.status() : agent.status
		if (typeof status === 'string') return status === 'running'
		return agent.running === true
	}

	/** Windows refuses to unlink a log another handle still writes; retry before giving up. */
	const removeWithRetry = async (remove) => {
		for (let attempt = 0; ; attempt++) {
			try {
				remove()
				return
			} catch (error) {
				const code = String(error?.code ?? '')
				const busy = code === 'EBUSY' || code === 'EPERM' || code === 'EACCES'
				if (!busy || attempt >= 4) throw error
				await new Promise(resolve => setTimeout(resolve, 120))
			}
		}
	}

	const forgetAccounting = async (id) => {
		try { await ctx.workspaceRegistry.unarchiveSession(id) } catch { /* already gone */ }
		for (const workspace of ctx.workspaceRegistry.list()) {
			if (!workspace.sessionIds.includes(id)) continue
			try { await workspace.detachSession(id) } catch { /* accounting is best effort */ }
		}
	}

	const dropCache = async (id) => {
		await removeWithRetry(() => {
			rmSync(join(cacheRoot, `${encodeSegment(id)}.json`), { force: true })
			rmSync(join(cacheRoot, `${id}.json`), { force: true })
		})
	}

	const deleteOne = async (id) => {
		if (!SAFE_ID.test(id)) return { id, ok: false, reason: 'invalid' }
		// A running Agent is inside a turn; deleting underneath it would corrupt the session.
		if (isRunning(ctx.agents.get(id))) return { id, ok: false, reason: 'running' }
		const dirs = sessionDirs(sessionsRoot, id)
		await forgetAccounting(id)
		if (dirs.length === 0) {
			try {
				await dropCache(id)
			} catch { /* nothing left to clean is the point */ }
			return { id, ok: false, reason: 'missing' }
		}
		try {
			for (const dir of dirs) await removeWithRetry(() => rmSync(dir, { recursive: true, force: true }))
			await dropCache(id)
			return { id, ok: true }
		} catch (error) {
			const code = String(error?.code ?? error?.message ?? error)
			return { id, ok: false, reason: code === 'EBUSY' || code === 'EPERM' || code === 'EACCES' ? 'locked' : code }
		}
	}

	const run = async (action, ids) => {
		if (!Array.isArray(ids) || ids.length === 0) throw new Error('ids must be a non-empty array')
		if (ids.length > maxBatch) throw new Error(`at most ${maxBatch} ids per request`)
		const results = []
		for (const raw of ids) {
			const id = String(raw)
			results.push(action === 'archive' ? await archiveOne(id)
				: action === 'unarchive' ? await unarchiveOne(id)
				: action === 'delete' ? await deleteOne(id)
				: { id, ok: false, reason: 'unknown-action' })
		}
		return results
	}

	ctx.effect(() => ctx.webServer.register({
		kind: 'exact',
		path: '/api/session-manager/op',
		async handler(req, res) {
			const send = (status, payload) => {
				res.writeHead(status, {
					'content-type': 'application/json; charset=utf-8',
					'cache-control': 'no-store',
				})
				res.end(JSON.stringify(payload))
			}
			if (req.method !== 'POST') return send(405, { error: 'method not allowed' })
			if (!sameOriginLoopback(req)) return send(403, { error: 'forbidden' })
			if (!String(req.headers['content-type'] ?? '').includes('application/json')) {
				return send(415, { error: 'application/json required' })
			}
			try {
				const body = await readJson(req)
				const results = await run(String(body?.action ?? ''), body?.ids)
				send(200, { results })
			} catch (error) {
				send(400, { error: String(error?.message ?? error) })
			}
		},
	}))

	// Storage facts only the Host can read: how much disk one conversation holds.
	ctx.effect(() => ctx.webServer.register({
		kind: 'exact',
		path: '/api/session-manager/sizes',
		handler(req, res) {
			const send = (status, payload) => {
				res.writeHead(status, {
					'content-type': 'application/json; charset=utf-8',
					'cache-control': 'no-store',
				})
				res.end(JSON.stringify(payload))
			}
			if (req.method !== 'GET') return send(405, { error: 'method not allowed' })
			if (!sameOriginLoopback(req)) return send(403, { error: 'forbidden' })
			const sizes = {}
			try {
				for (const entry of readdirSync(sessionsRoot, { withFileTypes: true })) {
					if (!entry.isDirectory()) continue
					const project = join(sessionsRoot, entry.name)
					for (const session of readdirSync(project, { withFileTypes: true })) {
						if (!session.isDirectory()) continue
						sizes[session.name] = logBytes(join(project, session.name))
					}
				}
			} catch {
				// An unreadable store only means no size hints.
			}
			send(200, { sizes })
		},
	}))
}
