import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { Archive, Check, ChevronDown, Copy, Eye, EyeOff, ExternalLink, KeyRound, LayoutGrid, LockKeyhole, LogOut, Menu, MoreHorizontal, Plus, Search, ShieldCheck, Star, X } from 'lucide-react'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })
const categories = ['Personal', 'Work', 'Finance', 'Shopping', 'Social', 'Other']

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('vault_token'))
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('vault_user') || 'null'))
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('vault_token')))
  const [authMode, setAuthMode] = useState('login')
  const [authError, setAuthError] = useState('')
  const [busy, setBusy] = useState(false)
  const [active, setActive] = useState('All items')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [visible, setVisible] = useState({})
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const searchRef = useRef(null)
  const toastTimer = useRef(null)

  const toast = useCallback((message) => {
    setNotice(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setNotice(''), 2600)
  }, [])

  const loadItems = useCallback(async (authToken = token) => {
    if (!authToken) return
    setLoading(true)
    try {
      const { data } = await api.get('/passwords', { headers: { Authorization: `Bearer ${authToken}` } })
      setItems(data)
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem('vault_token'); localStorage.removeItem('vault_user')
        setToken(null); setUser(null); toast('Session expired. Please sign in again.')
      } else toast(error.response?.data?.error || (error.code === 'ERR_NETWORK' ? 'Can’t connect to the API. Start the backend server and try again.' : 'Could not load your vault'))
    } finally { setLoading(false) }
  }, [token, toast])

  useEffect(() => {
    if (!token) return undefined
    const timer = window.setTimeout(() => loadItems(token), 0)
    return () => window.clearTimeout(timer)
  }, [token, loadItems])
  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchRef.current?.focus() }
      if (event.key === 'Escape') { setModal(false); setSelected(null) }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!mobileNav) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [mobileNav])

  const filtered = useMemo(() => items.filter(item => {
    const text = `${item.site_name} ${item.site_username} ${item.category} ${item.site_url}`.toLowerCase()
    return text.includes(query.toLowerCase()) && (active !== 'Favorites' || item.favorite) && (active === 'All items' || active === 'Favorites' || active === 'Passwords' || item.category === active)
  }), [items, query, active])

  const authenticate = async (event) => {
    event.preventDefault(); setBusy(true); setAuthError('')
    const values = new FormData(event.currentTarget)
    const credentials = { email: values.get('email').trim().toLowerCase(), password: values.get('password') }
    try {
      const { data } = authMode === 'register'
        ? await api.post('/auth/register', credentials)
        : await api.post('/auth/login', credentials)
      localStorage.setItem('vault_token', data.token); localStorage.setItem('vault_user', JSON.stringify(data.user))
      setUser(data.user); setToken(data.token); toast(authMode === 'register' ? 'Your vault is ready' : 'Welcome back')
    } catch (error) { setAuthError(error.response?.data?.error || (error.code === 'ERR_NETWORK' ? 'Can’t connect to the API. Start the backend server and try again.' : 'Could not create your account. Please try again.')) }
    finally { setBusy(false) }
  }

  const saveItem = async (event) => {
    event.preventDefault(); setBusy(true)
    const data = new FormData(event.currentTarget)
    const payload = { site_name: data.get('name').trim(), site_username: data.get('username').trim(), password: data.get('password'), category: data.get('category'), site_url: data.get('website').trim(), favorite: editing?.favorite || false }
    try {
      const headers = { Authorization: `Bearer ${token}` }
      if (editing) await api.put(`/passwords/${editing.id}`, payload, { headers })
      else await api.post('/passwords', payload, { headers })
      await loadItems(); setModal(false); setEditing(null); toast(editing ? 'Password updated' : 'Password saved')
    } catch (error) { toast(error.response?.data?.error || 'Could not save password') }
    finally { setBusy(false) }
  }

  const toggleFavorite = async (item) => {
    try {
      await api.put(`/passwords/${item.id}`, { site_name: item.site_name, site_username: item.site_username, password: item.password, category: item.category, site_url: item.site_url, favorite: !item.favorite }, { headers: { Authorization: `Bearer ${token}` } })
      setItems(current => current.map(row => row.id === item.id ? { ...row, favorite: !row.favorite } : row))
    } catch { toast('Could not update favorite') }
  }

  const deleteItem = async (item) => {
    try {
      await api.delete(`/passwords/${item.id}`, { headers: { Authorization: `Bearer ${token}` } })
      setItems(current => current.filter(row => row.id !== item.id)); setSelected(null); toast('Password deleted')
    } catch { toast('Could not delete password') }
  }

  const copy = async (value, label) => {
    try { await navigator.clipboard.writeText(value); toast(`${label} copied`) } catch { toast('Clipboard access is unavailable') }
  }
  const logout = () => { localStorage.removeItem('vault_token'); localStorage.removeItem('vault_user'); setToken(null); setUser(null); setItems([]); setActive('All items') }
  const beginEdit = (item) => { setEditing(item); setModal(true); setSelected(null) }

  if (!token) return <div className="auth-page"><div className="auth-card"><p className="eyebrow">A MORE PRIVATE EVERYDAY</p><h1>{authMode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1><p className="auth-subtitle">{authMode === 'login' ? 'Sign in to access your saved passwords.' : 'One account for the passwords you rely on.'}</p><form onSubmit={authenticate}><label>Email address<input type="email" name="email" placeholder="you@example.com" autoComplete="email" required/></label><label>Master password<input type="password" name="password" placeholder="At least 6 characters" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} minLength="6" required/></label>{authError && <p className="form-error" role="alert">{authError}</p>}<button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}</button></form><p className="auth-switch">{authMode === 'login' ? 'New to Vault?' : 'Already have an account?'} <button onClick={() => { setAuthError(''); setAuthMode(authMode === 'login' ? 'register' : 'login') }}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></p></div><p className="auth-foot"><ShieldCheck size={14}/> Your passwords are encrypted before storage.</p></div>

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><LockKeyhole size={18}/></div><span>vault<span className="brand-dot">.</span></span><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18}/></button></div>
      <div className="vault-switch"><span className="vault-avatar">{(user?.email || 'V').slice(0,1).toUpperCase()}</span><span className="vault-label"><b>Personal vault</b><small>{user?.email}</small></span><ChevronDown size={15}/></div>
      <button className="add-button" onClick={() => { setEditing(null); setModal(true) }}><Plus size={16}/> Add password</button>
      <div className="side-label">YOUR VAULT</div><nav className="nav-list">
        {[['All items', LayoutGrid, items.length], ['Passwords', KeyRound, items.length], ['Favorites', Star, items.filter(i => i.favorite).length], ...categories.map(label => [label, Archive, items.filter(i => i.category === label).length])].map(([label, Icon, count]) => <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMobileNav(false) }}><Icon size={16}/><span>{label}</span><small>{count}</small></button>)}
      </nav><div className="sidebar-bottom"><div className="security-card"><ShieldCheck size={16}/><b>Private by design</b><p>Your password entries are encrypted at rest in your vault.</p></div><button className="nav-item settings-link" onClick={logout}><LogOut size={16}/><span>Sign out</span></button><div className="profile"><div className="profile-avatar">{(user?.email || 'V').slice(0,1).toUpperCase()}</div><div><b>{user?.email}</b><small>Personal account</small></div></div></div>
    </aside>
    {mobileNav && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)}/>}
    <main className="main-area"><header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19}/></button><div className="breadcrumbs"><span>Vault</span><span className="crumb-slash">/</span><b>{active}</b></div><div className="top-actions"><div className="sync-status"><span className="sync-dot"/>{loading ? 'Syncing vault' : 'Connected'}</div><span className="avatar-small" title={user?.email} aria-label={user?.email}>{(user?.email || 'V').slice(0,1).toUpperCase()}</span></div></header>
      <section className="content"><div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR PERSONAL SPACE</div><h1>{active === 'All items' ? 'Your passwords' : active}</h1><p className="subtitle">A quieter place for the details you need to remember.</p></div><button className="primary-button" onClick={() => { setEditing(null); setModal(true) }}><Plus size={16}/> Add password</button></div>
        <div className="summary-grid"><div className="summary-card"><div className="summary-top"><span>Saved passwords</span><span className="summary-icon purple"><KeyRound size={16}/></span></div><div className="summary-value">{items.length}<span> {items.length === 1 ? 'entry' : 'entries'}</span></div><div className="summary-foot">Stored in your personal vault</div></div><div className="summary-card"><div className="summary-top"><span>Favorites</span><span className="summary-icon amber"><Star size={16}/></span></div><div className="summary-value">{items.filter(i => i.favorite).length}<span> saved</span></div><div className="summary-foot">Quick access to important logins</div></div><div className="summary-card"><div className="summary-top"><span>Vault status</span><span className="summary-icon green"><ShieldCheck size={16}/></span></div><div className="health-value">Private <span className="health-pill">● Encrypted</span></div><div className="summary-foot">Passwords encrypted at rest</div></div></div>
        <div className="items-heading"><div><h2>{active === 'All items' ? 'All passwords' : active} <span>{filtered.length}</span></h2><p>Only you can access this account’s saved entries.</p></div><div className="list-actions"><label className="search-box"><Search size={15}/><input ref={searchRef} placeholder="Search names, usernames…" value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></label></div></div>
        <div className="table-wrap"><table><thead><tr><th>WEBSITE</th><th>USERNAME</th><th>PASSWORD</th><th>GROUP</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><div className="item-name"><div className="site-icon">{item.site_name?.slice(0,1).toUpperCase()}</div><div><b>{item.site_name}</b>{item.site_url ? <a href={/^https?:\/\//i.test(item.site_url) ? item.site_url : `https://${item.site_url}`} target="_blank" rel="noreferrer"><ExternalLink size={10}/>{item.site_url}</a> : <small>No website</small>}</div></div></td><td><span className="username">{item.site_username || '—'}</span></td><td><div className="password-cell"><span className="password-text">{visible[item.id] ? item.password : '••••••••••••'}</span><button title={visible[item.id] ? 'Hide password' : 'Show password'} aria-label={visible[item.id] ? 'Hide password' : 'Show password'} onClick={() => setVisible(v => ({...v, [item.id]: !v[item.id]}))}>{visible[item.id] ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button title="Copy password" aria-label="Copy password" onClick={() => copy(item.password, 'Password')}><Copy size={13}/></button></div></td><td><span className="category-tag">{item.category || 'Personal'}</span></td><td><div className="row-actions"><button className={item.favorite ? 'is-favorite' : ''} title={item.favorite ? 'Remove favorite' : 'Add favorite'} aria-label={item.favorite ? 'Remove favorite' : 'Add favorite'} onClick={() => toggleFavorite(item)}><Star size={15} fill={item.favorite ? 'currentColor' : 'none'}/></button><button title="Item actions" aria-label="Item actions" onClick={() => setSelected(selected === item.id ? null : item.id)}><MoreHorizontal size={17}/></button>{selected === item.id && <div className="row-menu"><button onClick={() => copy(item.site_username || '', 'Username')} disabled={!item.site_username}>Copy username</button><button onClick={() => beginEdit(item)}>Edit password</button><button className="danger-action" onClick={() => deleteItem(item)}>Delete password</button></div>}</div></td></tr>)}</tbody></table>{loading && <div className="empty-state">Loading your vault…</div>}{!loading && !filtered.length && <div className="empty-state"><Search size={20}/><b>{items.length ? 'No matching passwords' : 'Your vault is empty'}</b><span>{items.length ? 'Try another search or group.' : 'Add a password to get started.'}</span>{!items.length && <button className="text-action" onClick={() => setModal(true)}>Add your first password</button>}</div>}<div className="table-footer"><span>{filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}</span><button className="refresh-button" onClick={() => loadItems()}>Refresh vault</button></div></div>
        <div className="encryption-note"><LockKeyhole size={14}/><span>Your passwords are encrypted at rest in the vault.</span><button onClick={() => toast('Password data is encrypted by the server before database storage.')}>About encryption</button></div>
      </section></main>
    {notice && <div className="toast" role="status"><Check size={15}/>{notice}</div>}
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) { setModal(false); setEditing(null) } }}><form className="item-modal" onSubmit={saveItem}><div className="modal-head"><div><span className="eyebrow">PRIVATE ENTRY</span><h2>{editing ? 'Edit password' : 'Add a password'}</h2></div><button type="button" className="close-modal" onClick={() => { setModal(false); setEditing(null) }} aria-label="Close"><X size={17}/></button></div><label>Website or service<input name="name" placeholder="e.g. Spotify" defaultValue={editing?.site_name || ''} required autoFocus maxLength="255"/></label><label>Username or email<input name="username" placeholder="you@example.com" defaultValue={editing?.site_username || ''} autoComplete="off"/></label><label>Password<input name="password" type="password" placeholder="Enter password" defaultValue={editing?.password || ''} autoComplete="new-password" required/></label><label>Website address <span className="optional">(optional)</span><input name="website" type="text" placeholder="example.com" defaultValue={editing?.site_url || ''}/></label><label>Group<select name="category" defaultValue={editing?.category || 'Personal'}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><div className="modal-actions"><button type="button" className="cancel-button" onClick={() => { setModal(false); setEditing(null) }}>Cancel</button><button className="primary-button" disabled={busy} type="submit"><LockKeyhole size={14}/>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save password'}</button></div></form></div>}
  </div>
}
export default App
