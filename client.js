window.__ModuleLoader__.load({
	id: 'dsh-session-manager',
	factory(require) {
		const React = require('react')
		const h = React.createElement

		const NS = 'session-manager'
		const PANEL = 'session-manager'
		/** One request carries at most this many ids, so a big selection still lands. */
		const CHUNK = 100

		const DICTS = {
			zh: {
				title: '全部会话',
				panelTitle: '全部会话',
				search: '搜索标题或会话 ID',
				all: '全部',
				active: '未归档',
				archived: '已归档',
				selectAll: '全选当前 {n} 项',
				selected: '已选 {n}',
				clearSelection: '取消选择',
				archive: '归档',
				unarchive: '取消归档',
				remove: '删除',
				confirmRemove: '再点一次删除 {n} 个',
				removeHint: '删除会抹掉磁盘上的会话记录，不可恢复。',
				deleteHint: '侧边栏会在重新载入后更新',
				refreshHint: '重新载入整个页面；侧边栏等其它地方的列表要刷新后才会更新',
				empty: '没有符合条件的对话。换个筛选，或清空搜索。',
				loading: '正在读取会话…',
				unsupported: '这个 DSH 版本没有向插件提供会话列表。',
				summary: '共 {total} 个 · 未归档 {active} · 已归档 {archived}',
				doneArchive: '已归档 {n} 个',
				doneUnarchive: '已取消归档 {n} 个',
				doneDelete: '已删除 {n} 个',
				failed: '{n} 个没成功：{list}',
				andMore: '等 {n} 个',
				reasonRunning: '正在运行',
				reasonMissing: '记录已不存在',
				reasonInvalid: 'ID 不合法',
				reasonLocked: '还有进程占着日志文件',
				ungrouped: '未分组',
				busy: '处理中…',
				archivedBadge: '已归档',
				pinnedBadge: '置顶',
				runningTitle: '正在运行',
				runningHint: '正在运行；先让它停下来才能归档或删除',
				open: '打开',
				refresh: '重新载入',
				menuSelect: '多选',
				menuUnselect: '取消选中',
				menuDelete: '删除…',
				expandAll: '全展开',
				expandLocked: '侧栏里没找到可展开的会话分组',
				barTitle: '批量管理',
				barPick: '勾选左侧会话',
				mixedNotice: '不可同时处理已归档和未归档会话',
			},
			en: {
				title: 'All conversations',
				panelTitle: 'All conversations',
				search: 'Search a title or session id',
				all: 'All',
				active: 'Not archived',
				archived: 'Archived',
				selectAll: 'Select all {n} shown',
				selected: '{n} selected',
				clearSelection: 'Clear selection',
				archive: 'Archive',
				unarchive: 'Unarchive',
				remove: 'Delete',
				confirmRemove: 'Click again to delete {n}',
				removeHint: 'Deleting erases the conversation log on disk. It cannot be undone.',
				deleteHint: 'the sidebar updates after a reload',
				refreshHint: 'Reload the whole page; other lists such as the sidebar catch up only after a reload',
				empty: 'No conversation matches. Try another filter, or clear the search.',
				loading: 'Reading conversations…',
				unsupported: 'This DSH version does not expose the session list to plugins.',
				summary: '{total} conversations · {active} not archived · {archived} archived',
				doneArchive: 'Archived {n}',
				doneUnarchive: 'Unarchived {n}',
				doneDelete: 'Deleted {n}',
				failed: '{n} failed: {list}',
				andMore: 'and {n} more',
				reasonRunning: 'still running',
				reasonMissing: 'log already gone',
				reasonInvalid: 'invalid id',
				reasonLocked: 'log file still held open',
				ungrouped: 'Ungrouped',
				busy: 'Working…',
				archivedBadge: 'Archived',
				pinnedBadge: 'Pinned',
				runningTitle: 'Running',
				runningHint: 'still running — stop it before archiving or deleting',
				open: 'Open',
				refresh: 'Reload',
				menuSelect: 'Select',
				menuUnselect: 'Deselect',
				menuDelete: 'Delete…',
				expandAll: 'Expand all',
				expandLocked: 'No collapsible session group found in the sidebar',
				barTitle: 'Bulk actions',
				barPick: 'Tick sessions on the left',
				mixedNotice: 'Archived and not-archived sessions cannot be handled together',
			},
		}

		const style = {
			page: {
				display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0,
				color: 'var(--dsw-alias-label-primary)',
			},
			head: { padding: '20px 24px 8px', display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' },
			h1: { margin: 0, fontSize: '17px', fontWeight: 600, lineHeight: 1.3 },
			sub: { color: 'var(--dsw-alias-label-secondary)', fontSize: '12px' },
			toolbar: { display: 'flex', gap: '8px', padding: '0 24px 10px', alignItems: 'center', flexWrap: 'wrap' },
			input: (focused) => ({
				flex: '1 1 200px', minWidth: '140px', height: '32px', padding: '0 10px', borderRadius: '8px',
				border: '1px solid ' + (focused ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l1)'),
				background: 'var(--dsw-alias-bg-layer-1)',
				color: 'inherit', fontSize: '13px', outline: 'none', boxSizing: 'border-box',
			}),
			seg: {
				display: 'inline-flex', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l1)',
				overflow: 'hidden', height: '32px',
			},
			notice: {
				minHeight: '26px', padding: '0 24px', display: 'flex', alignItems: 'center',
				fontSize: '11px', overflow: 'hidden',
			},
			list: { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '0 24px 12px' },
			row: {
				display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 6px',
				borderRadius: '8px', borderBottom: '1px solid var(--dsw-alias-border-l1)',
			},
			rowMain: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
			rowTitle: { fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
			rowMeta: {
				fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', display: 'flex', gap: '8px',
				overflow: 'hidden', whiteSpace: 'nowrap',
			},
			badge: (color) => ({
				fontSize: '11px', padding: '1px 7px', borderRadius: '999px', lineHeight: '16px',
				background: 'var(--dsw-alias-bg-layer-2)', color, flexShrink: 0, fontWeight: 500,
			}),
			tag: (color) => ({ fontSize: '11px', color, flexShrink: 0, fontWeight: 500 }),
			dot: { width: '7px', height: '7px', borderRadius: '50%', background: 'var(--dsw-alias-state-success-primary)', flexShrink: 0 },
			foot: {
				display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap',
				padding: '10px 24px', borderTop: '1px solid var(--dsw-alias-border-l1)',
				background: 'var(--dsw-alias-bg-layer-1)', flexShrink: 0,
			},
			btn: (tone, disabled) => ({
				height: '32px', padding: '0 12px', borderRadius: '8px', fontSize: '12px',
				cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.45 : 1,
				border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-2)',
				color: tone === 'danger' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-primary)',
				fontWeight: 500, transition: 'opacity .15s ease',
			}),
		}

		/** Fill `{name}` placeholders ourselves: the translate signature is not ours to assume. */
		function fill(text, params) {
			if (!params) return text
			return String(text).replace(/\{(\w+)\}/g, (match, key) => (params[key] === undefined ? match : String(params[key])))
		}

		function formatSize(bytes) {
			if (!Number.isFinite(bytes) || bytes <= 0) return ''
			if (bytes < 1024) return bytes + ' B'
			if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'
			return (bytes / 1024 / 1024).toFixed(1) + ' MB'
		}

		function formatWhen(ms, locale) {
			if (!Number.isFinite(ms) || ms <= 0) return ''
			const diff = Date.now() - ms
			const minute = 60_000
			const hour = 60 * minute
			const day = 24 * hour
			const zh = locale === 'zh'
			if (diff < minute) return zh ? '刚刚' : 'now'
			if (diff < hour) return Math.round(diff / minute) + (zh ? ' 分钟前' : 'm')
			if (diff < day) return Math.round(diff / hour) + (zh ? ' 小时前' : 'h')
			if (diff < 30 * day) return Math.round(diff / day) + (zh ? ' 天前' : 'd')
			return new Date(ms).toLocaleDateString(zh ? 'zh-CN' : 'en-US')
		}

		/** A checklist glyph, distinct from the neighbours' panel glyphs. */
		function PanelIcon(props) {
			const size = typeof props?.size === 'number' ? props.size : 18
			const width = props?.active ? 2.1 : 1.7
			return h('svg', {
				viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
				stroke: 'currentColor', strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round',
				'aria-hidden': true, style: { display: 'block' },
			},
			h('path', { d: 'M4 6.4h1.6M4 12h1.6M4 17.6h1.6' }),
			h('path', { d: 'M9 6.4h11M9 12h11M9 17.6h7' }))
		}

		/** Read the two slot-provided snapshots; both may lag on the first paint. */
		function useSnapshots(props) {
			const useWorkspaces = props && props.useWorkspaces
			const useSessions = props && props.useSessions
			const workspaces = useWorkspaces ? useWorkspaces(state => state) : null
			const sessions = useSessions ? useSessions(state => state) : null
			return { workspaces, sessions, wired: Boolean(useWorkspaces && useSessions) }
		}

		function buildRows(workspaces, sessions, hidden) {
			const byId = sessions.byId || {}
			const archived = new Set(workspaces.archivedSessionIds || [])
			const pinned = new Set(workspaces.pinnedSessionIds || [])
			const groupOf = new Map()
			for (const item of workspaces.items || []) {
				for (const id of item.sessionIds || []) if (!groupOf.has(id)) groupOf.set(id, item.title)
			}
			const rows = []
			for (const id of sessions.ids || []) {
				if (hidden.has(id)) continue
				const summary = byId[id]
				if (summary === undefined || summary.blank || summary.origin === 'subagent') continue
				rows.push({
					id,
					title: summary.displayTitle || summary.title || id,
					workspace: groupOf.get(id) || '',
					updatedAt: Number(summary.updatedAt) || 0,
					running: summary.running === true,
					archived: archived.has(id),
					pinned: pinned.has(id),
				})
			}
			rows.sort((a, b) => b.updatedAt - a.updatedAt)
			return rows
		}

		function SessionManagerPanel(props) {
			const t = props && props.t
			const locale = props && props.locale
			const api = props && props.api

			const [query, setQuery] = React.useState('')
			const [filter, setFilter] = React.useState('all')
			const [selected, setSelected] = React.useState(() => new Set())
			const [hidden, setHidden] = React.useState(() => new Set())
			const [busyAction, setBusyAction] = React.useState(null)
			const [confirming, setConfirming] = React.useState(false)
			const [notice, setNotice] = React.useState(null)
			const [sizes, setSizes] = React.useState({})
			const [hoverId, setHoverId] = React.useState(null)
			const [focused, setFocused] = React.useState(false)
			const allRef = React.useRef(null)
			const { workspaces, sessions, wired } = useSnapshots(props)

			const rows = React.useMemo(() => {
				if (!workspaces || !sessions) return null
				return buildRows(workspaces, sessions, hidden)
			}, [workspaces, sessions, hidden])

			const visible = React.useMemo(() => {
				if (!rows) return []
				const needle = query.trim().toLowerCase()
				return rows.filter((row) => {
					if (filter === 'active' && row.archived) return false
					if (filter === 'archived' && !row.archived) return false
					if (needle === '') return true
					return row.title.toLowerCase().includes(needle) || row.id.toLowerCase().includes(needle)
				})
			}, [rows, query, filter])

			/** One source of truth: what the footer counts is exactly what the buttons send. */
			const chosen = React.useMemo(
				() => visible.filter(row => selected.has(row.id)).map(row => row.id),
				[visible, selected],
			)
			const titleOf = (id) => {
				const row = rows && rows.find(item => item.id === id)
				return row ? row.title : id
			}

			React.useEffect(() => {
				if (api.fetchSizes) api.fetchSizes().then(setSizes).catch(() => {})
			}, [])

			React.useEffect(() => {
				if (!confirming) return undefined
				const timer = setTimeout(() => setConfirming(false), 5000)
				return () => clearTimeout(timer)
			}, [confirming])

			const allShown = visible.length > 0 && visible.every(row => selected.has(row.id))
			const someShown = !allShown && chosen.length > 0
			React.useEffect(() => {
				if (allRef.current) allRef.current.indeterminate = someShown
			}, [someShown])

			const resetSelection = () => {
				setSelected(new Set())
				setConfirming(false)
				setNotice(null)
			}

			const toggle = (id) => {
				if (busyAction) return
				setSelected((current) => {
					const next = new Set(current)
					if (next.has(id)) next.delete(id)
					else next.add(id)
					return next
				})
				setConfirming(false)
				setNotice(null)
			}

			const toggleAll = () => {
				if (busyAction) return
				setSelected((current) => {
					if (allShown) {
						const next = new Set(current)
						for (const row of visible) next.delete(row.id)
						return next
					}
					return new Set([...current, ...visible.map(row => row.id)])
				})
				setConfirming(false)
				setNotice(null)
			}

			/** Accept both the short reasons this plugin returns and the registry's own error names. */
			const reasonText = (reason) => reason === 'running' || reason === 'WorkspaceActiveSessionError' ? t('reasonRunning')
				: reason === 'missing' || reason === 'WorkspaceUnknownSessionError' ? t('reasonMissing')
				: reason === 'invalid' ? t('reasonInvalid')
				: reason === 'locked' ? t('reasonLocked')
				: String(reason)

			const run = async (action) => {
				if (busyAction) return
				const ids = [...chosen]
				if (ids.length === 0) return
				setBusyAction(action)
				setNotice(null)
				try {
					const results = []
					for (let at = 0; at < ids.length; at += CHUNK) {
						const slice = ids.slice(at, at + CHUNK)
						results.push(...await api.operate(action, slice))
					}
					const ok = results.filter(item => item.ok)
					const failed = results.filter(item => !item.ok)
					if (action === 'delete' && ok.length > 0) {
						setHidden((current) => new Set([...current, ...ok.map(item => item.id)]))
					}
					setSelected((current) => {
						const next = new Set(current)
						for (const id of ok.map(item => item.id)) next.delete(id)
						return next
					})
					const done = ok.length === 0 ? '' : fill(
						action === 'archive' ? t('doneArchive')
							: action === 'unarchive' ? t('doneUnarchive')
							: t('doneDelete'),
						{ n: ok.length },
					)
					let text = done
					if (failed.length > 0) {
						const named = failed.slice(0, 3).map((item) => '「' + titleOf(item.id) + '」' + reasonText(item.reason))
							.join('、')
						const extra = failed.length > 3 ? '，' + fill(t('andMore'), { n: failed.length - 3 }) : ''
						const detail = fill(t('failed'), { n: failed.length, list: named + extra })
						text = text === '' ? detail : text + '；' + detail
					}
					if (action === 'delete' && ok.length > 0) text = text + '；' + t('deleteHint')
					setNotice({ tone: failed.length === 0 ? 'ok' : 'warn', text })
				} catch (error) {
					setNotice({ tone: 'warn', text: String(error && error.message ? error.message : error) })
				} finally {
					setBusyAction(null)
					setConfirming(false)
				}
			}

			if (!wired) {
				return h('div', { style: { ...style.page, padding: '24px' } },
					h('p', { style: style.sub }, t('unsupported')))
			}
			if (rows === null) {
				return h('div', { style: { ...style.page, padding: '24px' } },
					h('p', { style: style.sub }, t('loading')))
			}

			const activeCount = rows.filter(row => !row.archived).length
			const archivedCount = rows.length - activeCount
			const multiWorkspace = ((workspaces && workspaces.items) || []).length > 1
			const busy = busyAction !== null

			const renderRow = (row) => {
				const checked = selected.has(row.id)
				const hovered = hoverId === row.id
				const meta = []
				if (multiWorkspace || row.workspace === '') {
					meta.push(h('span', { key: 'ws', style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, row.workspace || t('ungrouped')))
				}
				meta.push(h('span', { key: 'when' }, formatWhen(row.updatedAt, locale)))
				const size = formatSize(sizes[row.id])
				if (size) meta.push(h('span', { key: 'size' }, size))
				return h('div', {
					key: row.id,
					'data-session-id': row.id,
					onMouseEnter: () => setHoverId(row.id),
					onMouseLeave: () => setHoverId((current) => (current === row.id ? null : current)),
					style: {
						...style.row,
						background: checked
							? 'var(--dsw-alias-bg-layer-2)'
							: hovered ? 'var(--dsw-alias-bg-layer-1)' : 'transparent',
					},
				},
				h('input', {
					type: 'checkbox', checked, disabled: busy, onChange: () => toggle(row.id),
					'aria-label': row.title,
					style: {
						width: '15px', height: '15px', accentColor: 'var(--dsw-alias-brand-primary)',
						cursor: busy ? 'not-allowed' : 'pointer', flexShrink: 0,
					},
				}),
				h('div', {
					style: { ...style.rowMain, cursor: busy ? 'default' : 'pointer' },
					onClick: () => toggle(row.id),
					title: row.title,
				},
					h('span', { style: style.rowTitle }, row.title),
					h('span', { style: style.rowMeta }, meta)),
				row.running ? h('span', { style: style.dot, title: t('runningTitle'), 'aria-label': t('runningTitle') }) : null,
				row.pinned ? h('span', { style: style.tag('var(--dsw-alias-label-secondary)') }, t('pinnedBadge')) : null,
				row.archived ? h('span', { style: style.badge('var(--dsw-alias-label-secondary)') }, t('archivedBadge')) : null,
				!row.archived && hovered && !busy
					? h('button', {
						type: 'button',
						style: { ...style.btn(undefined, false), height: '26px', padding: '0 8px', background: 'transparent' },
						onClick: (event) => { event.stopPropagation(); api.open(row.id) },
					}, t('open'))
					: null)
			}

			const tab = (key, label) => h('button', {
				key,
				type: 'button',
				role: 'tab',
				'aria-selected': filter === key,
				disabled: busy,
				onClick: () => { resetSelection(); setFilter(key) },
				style: {
					padding: '0 14px', border: 'none', fontSize: '12px',
					cursor: busy ? 'not-allowed' : 'pointer',
					background: filter === key ? 'var(--dsw-alias-bg-layer-2)' : 'transparent',
					color: filter === key ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-secondary)',
					fontWeight: filter === key ? 600 : 400,
					boxShadow: filter === key ? 'inset 0 0 0 1px var(--dsw-alias-border-l2)' : 'none',
				},
			}, label)

			const footDisabled = busy || chosen.length === 0

			return h('div', { style: style.page },
				h('div', { style: style.head },
					h('h1', { style: style.h1 }, t('panelTitle')),
					h('span', { style: style.sub }, fill(t('summary'), { total: rows.length, active: activeCount, archived: archivedCount }))),
				h('div', { style: style.toolbar },
					h('input', {
						style: style.input(focused),
						placeholder: t('search'),
						value: query,
						onFocus: () => setFocused(true),
						onBlur: () => setFocused(false),
						onChange: (event) => { resetSelection(); setQuery(event.target.value) },
						'aria-label': t('search'),
					}),
					h('div', { style: style.seg, role: 'tablist' },
						tab('all', t('all')), tab('active', t('active')), tab('archived', t('archived'))),
					h('button', {
						type: 'button',
						style: style.btn(undefined, false),
						title: t('refreshHint'),
						onClick: () => location.reload(),
					}, t('refresh'))),
				h('div', { style: style.notice },
					notice
						? h('span', {
							role: 'status',
							style: {
								overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
								color: notice.tone === 'ok' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)',
							},
							title: notice.text,
						}, notice.text)
						: null),
				h('div', { style: style.list },
					workspaces.phase !== 'ready' && rows.length === 0
						? h('p', { style: { ...style.sub, padding: '32px 6px' } }, t('loading'))
						: visible.length === 0
							? h('p', { style: { ...style.sub, padding: '32px 6px' } }, t('empty'))
							: visible.map(renderRow)),
				h('div', { style: style.foot },
					h('label', {
						style: {
							display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '12px',
							cursor: busy || visible.length === 0 ? 'not-allowed' : 'pointer',
							opacity: visible.length === 0 ? 0.45 : 1,
						},
					},
					h('input', {
						ref: allRef, type: 'checkbox', checked: allShown, disabled: busy || visible.length === 0,
						onChange: toggleAll,
						style: { width: '15px', height: '15px', accentColor: 'var(--dsw-alias-brand-primary)' },
					}),
					h('span', null, fill(t('selectAll'), { n: visible.length }))),
					h('span', { style: { ...style.sub, minWidth: '54px' } }, fill(t('selected'), { n: chosen.length })),
					chosen.length > 0
						? h('button', {
							type: 'button',
							style: { ...style.btn(undefined, busy), border: 'none', background: 'transparent', padding: '0 6px' },
							disabled: busy,
							onClick: resetSelection,
						}, t('clearSelection'))
						: null,
					h('span', { style: { flex: 1 } }),
					h('button', {
						type: 'button', style: style.btn(undefined, footDisabled), disabled: footDisabled,
						title: chosen.length === 0 ? '' : t('archive'),
						onClick: () => run('archive'),
					}, busyAction === 'archive' ? t('busy') : t('archive')),
					h('button', {
						type: 'button', style: style.btn(undefined, footDisabled), disabled: footDisabled,
						onClick: () => run('unarchive'),
					}, busyAction === 'unarchive' ? t('busy') : t('unarchive')),
					h('button', {
						type: 'button',
						style: confirming
							? { ...style.btn('danger', footDisabled), border: '1px solid var(--dsw-alias-state-error-primary)' }
							: style.btn('danger', footDisabled),
						disabled: footDisabled,
						title: t('removeHint'),
						onClick: () => {
							if (confirming) run('delete')
							else setConfirming(true)
						},
					}, busyAction === 'delete' ? t('busy')
						: confirming ? fill(t('confirmRemove'), { n: chosen.length }) : t('remove'))))
		}

		return {
			inject: ['slots', 'locale', 'uiWorkspace', 'layout'],
			apply(ctx) {
				for (const [locale, dict] of Object.entries(DICTS)) {
					ctx.effect(() => ctx.locale.register(NS, locale, dict))
				}
				const t = ctx.locale.bind(NS)
				const localeOf = () => {
					const snapshot = ctx.locale.getSnapshot() || {}
					return snapshot.locale || snapshot.id || snapshot.active || 'en'
				}

				const api = {
					async operate(action, ids) {
						const response = await fetch('/api/session-manager/op', {
							method: 'POST',
							headers: { 'content-type': 'application/json' },
							body: JSON.stringify({ action, ids }),
							cache: 'no-store',
						})
						const payload = await response.json().catch(() => null)
						if (!response.ok) throw new Error(payload && payload.error ? payload.error : 'request failed (' + response.status + ')')
						return Array.isArray(payload && payload.results) ? payload.results : []
					},
					async fetchSizes() {
						const response = await fetch('/api/session-manager/sizes', { cache: 'no-store' })
						if (!response.ok) return {}
						const payload = await response.json().catch(() => null)
						return payload && payload.sizes ? payload.sizes : {}
					},
					open(sessionId) {
						try {
							ctx.uiWorkspace.openSession(sessionId)
							ctx.layout.selectPanel('conversation')
						} catch { /* the shell keeps the current panel */ }
					},
				}

				// ── 寄生在自带侧栏上的三块 ────────────────────────────────────
				// 选中集不能靠 React context：sidebar.session.row.leading 每行一个
				// 独立实例，与菜单项、底部条不在同一棵树里。模块级 store 才是共享点。
				let selState = { on: false, ids: new Set(), confirming: false, notice: null, busy: null }
				const selSubs = new Set()
				const selGet = () => selState
				const selSub = (fn) => { selSubs.add(fn); return () => { selSubs.delete(fn) } }
				const selSet = (patch) => {
					selState = { ...selState, ...patch }
					for (const fn of [...selSubs]) fn()
				}
				function useSelection() {
					return React.useSyncExternalStore
						? React.useSyncExternalStore(selSub, selGet, selGet)
						: selGet()
				}
				const toggleSel = (id) => {
					const next = new Set(selState.ids)
					if (next.has(id)) next.delete(id)
					else next.add(id)
					selSet({ ids: next, confirming: false, notice: null })
				}
				/** 菜单行的关闭由 owner 注入的 hookContext 承担，取不到就算了。 */
				const closeMenu = (props) => {
					try {
						const hook = props && props.useMenuOpenState
						if (typeof hook !== 'function') return
						const state = hook()
						if (state && typeof state[1] === 'function') state[1](false)
					} catch { /* 菜单自己会关 */ }
				}

				const menuRowStyle = (hover, danger) => ({
					display: 'flex', alignItems: 'center', width: '100%', boxSizing: 'border-box',
					padding: '7px 12px', border: 'none', borderRadius: '6px',
					fontSize: '13px', lineHeight: 1.4, textAlign: 'left', whiteSpace: 'nowrap',
					cursor: 'pointer',
					color: danger ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-primary)',
					background: hover ? 'var(--dsw-alias-bg-layer-2)' : 'transparent',
				})

				/** 自带 … 菜单里的一行：多选 / 取消选中。 */
				function MenuSelectRow(props) {
					const sel = useSelection()
					const [hover, setHover] = React.useState(false)
					const picked = sel.on && sel.ids.has(props.sessionId)
					return h('button', {
						type: 'button',
						role: 'menuitem',
						style: menuRowStyle(hover, false),
						onMouseEnter: () => setHover(true),
						onMouseLeave: () => setHover(false),
						onClick: () => {
							if (sel.on === false) selSet({ on: true, ids: new Set([props.sessionId]), confirming: false, notice: null })
							else toggleSel(props.sessionId)
							closeMenu(props)
						},
					}, picked ? props.t('menuUnselect') : props.t('menuSelect'))
				}

				/** 自带 … 菜单里的一行：删除。点了先选中并进入二次确认，不直接抹盘。 */
				function MenuDeleteRow(props) {
					const [hover, setHover] = React.useState(false)
					return h('button', {
						type: 'button',
						role: 'menuitem',
						style: menuRowStyle(hover, true),
						onMouseEnter: () => setHover(true),
						onMouseLeave: () => setHover(false),
						onClick: () => {
							selSet({ on: true, ids: new Set([props.sessionId]), confirming: true, notice: null })
							closeMenu(props)
						},
					}, props.t('menuDelete'))
				}

				/** 会话行首 16px 格子里的勾选框；没进多选模式时什么都不占。 */
				function RowCheckBox(props) {
					const sel = useSelection()
					if (sel.on === false) return null
					return h('input', {
						type: 'checkbox',
						'data-sm-check': 'react',
						checked: sel.ids.has(props.sessionId),
						'aria-label': props.t ? props.t('menuSelect') : 'select',
						onClick: (event) => event.stopPropagation(),
						onChange: () => toggleSel(props.sessionId),
						style: {
							width: '16px', height: '16px', margin: '0 -1px', flexShrink: 0,
							accentColor: 'var(--dsw-alias-brand-primary)', cursor: 'pointer',
						},
					})
				}

				const barStyle = {
					position: 'fixed', left: '12px', bottom: '64px', zIndex: 40,
					display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap',
					maxWidth: 'min(560px, calc(100vw - 24px))',
					padding: '8px 10px', borderRadius: '10px',
					background: 'var(--dsw-alias-bg-layer-2)',
					border: '1px solid var(--dsw-alias-border-l1)',
					boxShadow: '0 8px 24px rgba(0, 0, 0, .18)',
					fontSize: '12px', color: 'var(--dsw-alias-label-primary)',
					pointerEvents: 'auto',
				}

				/** 底部批量操作条：多选开着才出现，和菜单/勾选框共用同一个选中集。 */
				function SelectionBar(props) {
					const sel = useSelection()
					const t = props.t
					const useSessions = props.useSessions
					const useWorkspaces = props.useWorkspaces
					const sessions = typeof useSessions === 'function' ? useSessions(state => state) : null
					const workspaces = typeof useWorkspaces === 'function' ? useWorkspaces(state => state) : null
					const archivedSet = React.useMemo(
						() => new Set((workspaces && workspaces.archivedSessionIds) || []),
						[workspaces],
					)
					// 全选只收未归档的：混进归档的整条会被拦下，那样按钮就永远点不动了。
					const allIds = React.useMemo(() => {
						const out = []
						if (sessions === null || sessions === undefined) return out
						const byId = sessions.byId || {}
						for (const id of sessions.ids || []) {
							const summary = byId[id]
							if (summary === undefined || summary.blank || summary.origin === 'subagent') continue
							if (archivedSet.has(id)) continue
							out.push(id)
						}
						return out
					}, [sessions, archivedSet])

					if (sel.on === false) return null
					const chosen = [...sel.ids]
					const archivedCount = chosen.filter(id => archivedSet.has(id)).length
					const archivedOnly = chosen.length > 0 && archivedCount === chosen.length
					// 已归档和未归档混在一起时没有任何合法动作：不动选中集，只拦下来提示。
					const mixed = chosen.length > 0 && archivedCount > 0 && archivedCount < chosen.length
					const busy = sel.busy !== null
					const idle = busy || chosen.length === 0
					const blocked = mixed || idle
					const notice = mixed ? { tone: 'warn', text: t('mixedNotice') } : sel.notice
					const btn = (label, onClick, disabled, tone) => h('button', {
						type: 'button',
						style: { ...style.btn(tone, disabled), height: '28px', padding: '0 10px' },
						disabled,
						onClick,
					}, label)
					const clear = btn(t('clearSelection'), () => selSet({ on: false, ids: new Set(), confirming: false, notice: null }), false)
					return h('div', { style: barStyle, role: 'toolbar', 'aria-label': t('barTitle') },
						h('span', { style: { fontWeight: 600, whiteSpace: 'nowrap' } }, t('barTitle')),
						h('span', { style: { color: 'var(--dsw-alias-label-secondary)', whiteSpace: 'nowrap' } },
							chosen.length === 0 ? t('barPick') : fill(t('selected'), { n: chosen.length })),
						notice
							? h('span', {
								role: 'status',
								style: {
									maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
									color: notice.tone === 'ok' ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)',
								},
								title: notice.text,
							}, notice.text)
							: null,
						h('span', { style: { flex: 1 } }),
						archivedOnly ? null : btn(fill(t('selectAll'), { n: allIds.length }),
							() => selSet({ ids: new Set(allIds), confirming: false, notice: null }),
							busy || allIds.length === 0),
						archivedOnly ? null : btn(busy && sel.busy === 'archive' ? t('busy') : t('archive'),
							() => runBatch('archive'), blocked),
						btn(busy && sel.busy === 'unarchive' ? t('busy') : t('unarchive'),
							() => runBatch('unarchive'), blocked),
						archivedOnly ? null : btn(sel.busy === 'delete' ? t('busy')
								: sel.confirming ? fill(t('confirmRemove'), { n: chosen.length }) : t('remove'),
							() => { if (sel.confirming) runBatch('delete'); else selSet({ confirming: true }) },
							blocked, 'danger'),
						clear)
				}

				/**
				 * 归档行的行首格子自带留空，任何插槽都进不去，只能在 DOM 上补一个。
				 * 它不改 React 树（只往那个空 span 里塞一个 input），所以 React 重渲染
				 * 有可能把它带走——MutationObserver + 定时兜底各补一次、不重建。
				 */
				function DomChecks() {
					const sel = useSelection()
					React.useEffect(() => {
						const drop = () => {
							for (const node of document.querySelectorAll('[data-sm-check="dom"]')) node.remove()
						}
						if (sel.on === false) {
							drop()
							return undefined
						}
						const sync = () => {
							for (const row of document.querySelectorAll('[role="tree"] [data-row-key^="session:"]')) {
								const id = String(row.getAttribute('data-row-key')).slice('session:'.length)
								const cell = row.firstElementChild
								if (cell === null) continue
								const mine = cell.querySelector('[data-sm-check="dom"]')
								if (mine !== null) {
									const want = selState.ids.has(id)
									if (mine.checked !== want) mine.checked = want
									continue
								}
								// 有内容（我们的 React 勾选框，或自带状态点）就让开。
								if (cell.childElementCount > 0) continue
								const box = document.createElement('input')
								box.type = 'checkbox'
								box.setAttribute('data-sm-check', 'dom')
								box.checked = selState.ids.has(id)
								box.setAttribute('aria-label', 'select')
								box.style.cssText = 'display:block;width:15px;height:15px;margin:0;cursor:pointer;accent-color:var(--dsw-alias-brand-primary)'
								box.addEventListener('click', (event) => event.stopPropagation())
								box.addEventListener('mousedown', (event) => event.stopPropagation())
								box.addEventListener('change', () => toggleSel(id))
								cell.appendChild(box)
							}
						}
						sync()
						const tree = document.querySelector('[role="tree"]')
						const observer = typeof MutationObserver === 'function' && tree !== null
							? new MutationObserver(sync)
							: null
						if (observer !== null) observer.observe(tree, { childList: true, subtree: true })
						const timer = setInterval(sync, 800)
						return () => {
							if (observer !== null) observer.disconnect()
							clearInterval(timer)
							drop()
						}
					}, [sel.on, sel.ids])
					return null
				}

				/** 把一批 id 交给 Host，结果用底部条反馈；删除成功的会从选中集里摘掉。 */
				const runBatch = async (action) => {
					const ids = [...selState.ids]
					if (ids.length === 0) return
					selSet({ busy: action, notice: null })
					try {
						const results = []
						for (let at = 0; at < ids.length; at += CHUNK) {
							results.push(...await api.operate(action, ids.slice(at, at + CHUNK)))
						}
						const ok = results.filter(item => item.ok).map(item => item.id)
						const failed = results.filter(item => item.ok === false)
						let text = ok.length === 0 ? '' : fill(
							action === 'archive' ? t('doneArchive')
								: action === 'unarchive' ? t('doneUnarchive')
								: t('doneDelete'),
							{ n: ok.length },
						)
						if (failed.length > 0) {
							const named = failed.slice(0, 3).map(item => item.id + ' ' + reasonTextOf(item.reason)).join('、')
							const detail = fill(t('failed'), { n: failed.length, list: named })
							text = text === '' ? detail : text + '；' + detail
						}
						if (action === 'delete' && ok.length > 0) text = text + '；' + t('deleteHint')
						const next = new Set(selState.ids)
						for (const id of ok) next.delete(id)
						selSet({
							ids: next,
							on: next.size > 0,
							confirming: false,
							notice: { tone: failed.length === 0 ? 'ok' : 'warn', text },
						})
					} catch (error) {
						selSet({ notice: { tone: 'warn', text: String(error && error.message ? error.message : error) } })
					} finally {
						selSet({ busy: null })
					}
				}

				const reasonTextOf = (reason) => reason === 'running' || reason === 'WorkspaceActiveSessionError' ? t('reasonRunning')
					: reason === 'missing' || reason === 'WorkspaceUnknownSessionError' ? t('reasonMissing')
					: reason === 'invalid' ? t('reasonInvalid')
					: reason === 'locked' ? t('reasonLocked')
					: String(reason)

				/** 侧栏脚下的「全展开」：点的是自带那个 data-row-key=overflow:* 按钮。 */
				function ExpandAllButton(props) {
					const [busy, setBusy] = React.useState(false)
					const wide = props.wide !== false
					const t = props.t
					const run = async () => {
						if (busy) return
						setBusy(true)
						try {
							// 每点一次只抬高 5 行（源码：watermark + SESSION_WATERMARK_BASE），
							// 所以反复点，直到没有 aria-expanded="false" 的展开按钮为止。
							for (let round = 0; round < 80; round++) {
								const collapsed = Array.from(document.querySelectorAll('button[data-row-key^="overflow:"]'))
									.find(node => node.getAttribute('aria-expanded') === 'false')
								if (collapsed === undefined) break
								collapsed.click()
								await new Promise(resolve => setTimeout(resolve, 90))
							}
						} finally {
							setBusy(false)
						}
					}
					return h('button', {
						type: 'button',
						onClick: run,
						disabled: busy,
						title: t('expandAll'),
						'aria-label': t('expandAll'),
						style: {
							display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
							gap: '6px', height: '28px', padding: wide ? '0 8px' : 0,
							width: wide ? undefined : '28px', boxSizing: 'border-box',
							border: '1px solid var(--dsw-alias-border-l1)',
							borderRadius: '6px', background: 'transparent',
							color: 'var(--dsw-alias-label-secondary)', fontSize: '12px',
							cursor: busy ? 'progress' : 'pointer', opacity: busy ? 0.6 : 1,
						},
					},
					h('svg', {
						viewBox: '0 0 24 24', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
						strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
						'aria-hidden': true, style: { display: 'block' },
					}, h('path', { d: 'M6 9l6 6 6-6' })),
					wide ? h('span', null, t('expandAll')) : null)
				}

				ctx.slots.inject('main', () => ctx.slots.register(
					{ name: 'main', key: PANEL, locale: NS },
					props => h(SessionManagerPanel, { ...props, api, t, locale: localeOf() }),
				))

				ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
					name: 'sidebar.panellist',
					id: PANEL,
					order: 30,
					label: () => t('title'),
					locale: NS,
				}, PanelIcon))

				// 1) 自带会话行 … 菜单的两行，排在自带「归档」之前。
				ctx.slots.inject('sidebar.workspaces.session.menu.item', () => [
					ctx.slots.register({
						name: 'sidebar.workspaces.session.menu.item',
						id: 'sm-menu-select',
						order: 20,
						locale: NS,
					}, MenuSelectRow),
					ctx.slots.register({
						name: 'sidebar.workspaces.session.menu.item',
						id: 'sm-menu-delete',
						order: 21,
						locale: NS,
					}, MenuDeleteRow),
				])

				// 2) 会话行首那 16px 格子：多选开着才画勾选框。
				ctx.slots.inject('sidebar.session.row.leading', () => ctx.slots.register({
					name: 'sidebar.session.row.leading',
					id: 'sm-check',
					order: 5,
					locale: NS,
				}, RowCheckBox))

				// 3) 侧栏脚下：全展开。
				ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
					name: 'sidebar.footer.action',
					id: 'sm-expand-all',
					order: 40,
					locale: NS,
				}, ExpandAllButton))

				// 4) 底部批量操作条。
				ctx.slots.inject('shell.overlay', () => [
					ctx.slots.register({
						name: 'shell.overlay',
						id: 'sm-selection-bar',
						order: 55,
						locale: NS,
					}, SelectionBar),
					// 5) 归档行的勾选框只能落在 DOM 上（自带不给插槽），常驻但不渲染任何东西。
					ctx.slots.register({
						name: 'shell.overlay',
						id: 'sm-dom-checks',
						order: 56,
						locale: NS,
					}, DomChecks),
				])
			},
		}
	},
})
