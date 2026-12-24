import { useEffect, useRef, useState } from 'react'
import { client, db, D, Query, Permission as P, Role, call, upload } from './api'
import { Avatar, Logo } from './ui'
import Thread from './Thread'
import Settings from './Settings'
import Menu from './Menu'
import {
  MessageSquareText,
  Settings as Cog,
  Search
} from 'lucide-react'

const list = (tableId, queries) =>
  db.listRows({ databaseId: D, tableId, queries }).then(r => r.rows)

const preview = m => m ? (m.type === 'text' ? m.text : m.type) : ''

export default function Chat({ me, onLogout }) {
  const [users, setUsers] = useState([])
  const [msgs, setMsgs] = useState([])
  const [peerId, setPeer] = useState(null)
  const [q, setQ] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [, tick] = useState(0)

  const [view, setView] = useState('chats')
  const [unreadOnly, setUnreadOnly] = useState(false)

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') || 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', theme)
    } catch {}
    return () => {
      delete document.documentElement.dataset.theme
    }
  }, [theme])

  const self = users.find(u => u.$id === me.$id) || me
  const peerRef = useRef()
  const namesRef = useRef([])

  peerRef.current = peerId
  namesRef.current = users

  const load = () => {
    list('users', [Query.limit(500)]).then(setUsers)

    list('messages', [
      Query.orderDesc('$createdAt'),
      Query.limit(500)
    ]).then(r => setMsgs(r.reverse()))

    db.getRow({
      databaseId: D,
      tableId: 'blocks',
      rowId: me.$id
    }).then(() => setBlocked(true), () => setBlocked(false))
  }

  useEffect(() => {
    load()
    globalThis.Notification?.requestPermission()

    const put = (set, row) =>
      set(a => a.some(x => x.$id === row.$id)
        ? a.map(x => x.$id === row.$id ? row : x)
        : [...a, row])

    const off = client.subscribe(
      ['users', 'messages', 'blocks'].map(
        t => `databases.${D}.tables.${t}.rows`
      ),
      ({ events, payload: p }) => {
        const del = events.some(e => e.endsWith('.delete'))

        if (p.$tableId === 'blocks') {
          if (p.$id === me.$id) setBlocked(!del)
          return
        }

        if (p.$tableId === 'users') {
          put(setUsers, p)
          return
        }

        put(setMsgs, p)

        if (
          p.to === me.$id &&
          events.some(e => e.endsWith('.create')) &&
          (document.hidden || peerRef.current !== p.from) &&
          globalThis.Notification?.permission === 'granted'
        ) {
          new Notification(
            namesRef.current.find(u => u.$id === p.from)?.name || 'New message',
            { body: preview(p), tag: p.from }
          )
        }
      }
    )

    const beat = () => db.updateRow({
      databaseId: D,
      tableId: 'users',
      rowId: me.$id,
      data: { lastSeen: new Date().toISOString() }
    }).catch(() => {})

    beat()

    const a = setInterval(beat, 20000)
    const b = setInterval(() => tick(n => n + 1), 3000)

    window.addEventListener('online', load)

    return () => {
      off()
      clearInterval(a)
      clearInterval(b)
      window.removeEventListener('online', load)
    }
  }, [])

  const sent = useRef(new Set())

  useEffect(() => {
    const mark = () => {
      for (const status of ['read', 'delivered']) {
        const ids = msgs.filter(m =>
          m.to === me.$id &&
          m.status !== 'read' &&
          m.status !== status &&
          !sent.current.has(m.$id + status) &&
          (status === 'read'
            ? m.from === peerId && !document.hidden
            : !(m.from === peerId && !document.hidden))
        ).map(m => m.$id).slice(0, 50)

        if (!ids.length) continue

        ids.forEach(i => sent.current.add(i + status))

        call({ action: 'status', status, ids }).catch(() =>
          ids.forEach(i => sent.current.delete(i + status))
        )
      }
    }

    mark()
    document.addEventListener('visibilitychange', mark)

    return () => document.removeEventListener('visibilitychange', mark)
  }, [msgs, peerId])

  const rows = users
    .filter(u =>
      u.$id !== me.$id &&
      (u.name + u.phone).toLowerCase().includes(q.toLowerCase())
    )
    .map(u => {
      const m = msgs.filter(x => x.from === u.$id || x.to === u.$id)

      return {
        u,
        last: m.at(-1),
        unread: m.filter(x => x.from === u.$id && x.status !== 'read').length
      }
    })
    .sort((a, b) =>
      (b.last?.$createdAt || '').localeCompare(a.last?.$createdAt || '')
    )

  const peer = users.find(u => u.$id === peerId)

  const tab = (v, Icon, label) => (
    <button
      aria-label={label}
      title={label}
      onClick={() => setView(v)}
      className={`ib ${view === v ? 'bg-[var(--hover)]' : ''}`}
    >
      <Icon size={22} />
    </button>
  )

  return (
    <div className="h-full flex bg-[var(--bg)] overflow-hidden">

      {/* Desktop sidebar */}
      <nav className="hidden md:flex flex-col items-center gap-3 py-3 w-14 shrink-0 bg-[var(--panel)] border-r border-[var(--bd)]">
        {tab('chats', MessageSquareText, 'Chats')}

        <div className="flex-1" />

        {tab('settings', Cog, 'Settings')}

        <button
          onClick={() => setView('settings')}
          aria-label="Profile"
        >
          <Avatar user={self} size={32} />
        </button>
      </nav>

      {/* Chat list */}
      <aside className={`${peer ? 'hidden md:flex' : 'flex'} flex-1 md:flex-none md:w-[380px] min-w-0 flex-col border-r border-[var(--bd)]`}>
        {view === 'settings' ? (
          <Settings
            me={self}
            theme={theme}
            setTheme={setTheme}
            close={() => setView('chats')}
            onLogout={onLogout}
          />
        ) : (
          <>
            {/* Header */}
            <header className="flex items-center px-4 py-3">
              <b className="flex-1 text-xl text-[#00a884]">
                PingChat
              </b>

              {/* Mobile settings */}
              <button
                onClick={() => setView('settings')}
                className="ib md:hidden"
                aria-label="Settings"
              >
                <Cog size={22} />
              </button>

              <Menu items={[
                ['Settings', () => setView('settings')],
                ['Log out', onLogout]
              ]} />
            </header>

            {/* Search */}
            <div className="mx-3 flex items-center gap-3 bg-[var(--panel)] rounded-full px-4 py-2">
              <Search size={18} className="text-[var(--sub)]" />

              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search name or number"
                className="flex-1 min-w-0 bg-transparent outline-none text-sm"
              />
            </div>

            {/* Filters */}
            <div className="flex gap-2 px-3 py-2">
              {[['All', false], ['Unread', true]].map(([l, v]) => (
                <button
                  key={l}
                  onClick={() => setUnreadOnly(v)}
                  className={`text-sm rounded-full px-3 py-1 border border-[var(--bd)] ${
                    unreadOnly === v ? 'bg-[var(--out)]' : ''
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {/* Users */}
            <div className="flex-1 overflow-y-auto">
              {rows.filter(r => !unreadOnly || r.unread).map(({ u, last, unread }) => (
                <button
                  key={u.$id}
                  onClick={() => setPeer(u.$id)}
                  className={`w-full flex items-center gap-3 px-3 text-left hover:bg-[var(--hover)] ${
                    u.$id === peerId ? 'bg-[var(--panel)]' : ''
                  }`}
                >
                  <Avatar user={u} size={49} />

                  <div className="flex-1 min-w-0 py-3 border-b border-[var(--bd)]">
                    <div className="flex justify-between gap-2">
                      <span className="truncate">{u.name}</span>

                      <span className="text-xs text-[var(--sub)]">
                        {last && new Date(last.$createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2 text-sm text-[var(--sub)]">
                      <span className="truncate">
                        {preview(last) || u.phone}
                      </span>

                      {unread > 0 && (
                        <span className="bg-[#25d366] text-white text-xs rounded-full px-2 py-0.5">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* Conversation */}
      {peer ? (
        <Thread
          key={peer.$id}
          me={me}
          peer={peer}
          blocked={blocked}
          msgs={msgs.filter(m => m.from === peer.$id || m.to === peer.$id)}
          back={() => setPeer(null)}
        />
      ) : (
        <main className="hidden md:grid flex-1 place-items-center bg-[var(--panel)] text-[var(--sub)]">
          <div className="flex flex-col items-center gap-3">
            <Logo />
            <p>Pick a chat to start messaging</p>
          </div>
        </main>
      )}
    </div>
  )
}