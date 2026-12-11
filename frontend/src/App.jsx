import React, { useState, useEffect, useMemo } from 'react';
import { INITIAL_STATE, makeTxt } from './data/mockData.js';

function FolderIcon({ className = 'w-10 h-10' }) {
  return (
    <svg className={className} viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <rect x="16" y="16" width="480" height="480" rx="108" fill="#1e3a8a" />
      <path
        d="M88 148 C88 128 104 112 124 112 H208 C222 112 234 119 242 130 L262 154 H392 C412 154 428 170 428 190 V360 C428 380 412 396 392 396 H124 C104 396 88 380 88 360 Z"
        fill="#d97706"
      />
      <rect x="142" y="138" width="228" height="145" rx="12" fill="#ffffff" />
      <path
        d="M84 206 C84 190 97 178 113 178 H403 C419 178 432 190 432 206 L420 368 C419 384 406 396 390 396 H126 C110 396 97 384 96 368 Z"
        fill="#fbbf24"
      />
      <circle cx="256" cy="288" r="48" fill="#0f172a" />
      <rect x="234" y="284" width="44" height="32" rx="7" fill="#fbbf24" />
      <path
        d="M242 284 V274 C242 264 270 264 270 274 V284"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const API_BASE = '/api';

const mapApiItemToMessage = (item) => ({
  id: `api_${item.id}`,
  apiId: item.id,
  fromId: item.sender || 'EMP-001',
  toId: item.recipient || 'EMP-102',
  subject: item.title,
  body: item.body || '',
  folder: item.folder || 'Inbox',
  docStatus: item.status === 'pending' ? 'Pending' : item.status === 'finished' ? 'Finished' : 'New',
  confidential: false,
  viewOnly: false,
  pin: '',
  starred: false,
  read: false,
  trashedBy: [],
  time: item.created_at || 'Saved',
  attachments: [],
});

export default function App() {
  const [users, setUsers] = useState(INITIAL_STATE.users);
  const [messages, setMessages] = useState(INITIAL_STATE.messages);

  useEffect(() => {
    fetch(`${API_BASE}/items`)
      .then((res) => (res.ok ? res.json() : []))
      .then((items) => {
        if (Array.isArray(items) && items.length > 0) {
          const mapped = items.map(mapApiItemToMessage);
          setMessages([...mapped, ...INITIAL_STATE.messages]);
        }
      })
      .catch(() => {
        // Keep mock data if backend is unavailable
      });
  }, []);
  const [drafts, setDrafts] = useState(INITIAL_STATE.drafts);
  const [chats, setChats] = useState(INITIAL_STATE.chats);
  const [sessionUserId, setSessionUserId] = useState(null);

  // Navigation & UI state
  const [activeBox, setActiveBox] = useState('inbox');
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Auth state
  const [showForgot, setShowForgot] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [forgotForm, setForgotForm] = useState({ username: '', userId: '', newPass: '' });
  const [forgotStatus, setForgotStatus] = useState({ type: '', text: '' });

  // Modals & Chat
  const [composeOpen, setComposeOpen] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [composeData, setComposeData] = useState({
    toId: '',
    subject: '',
    folder: 'Projects',
    docStatus: 'New',
    confidential: false,
    viewOnly: false,
    pin: '',
    body: '',
    attachments: [],
  });

  const [adminOpen, setAdminOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', id: '', dept: '', username: '', password: '' });
  const [previewItem, setPreviewItem] = useState(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatPeerId, setChatPeerId] = useState('EMP-102');
  const [chatInput, setChatInput] = useState('');
  const [chatUnread, setChatUnread] = useState(false);

  // PIN unlock state
  const [unlockedIds, setUnlockedIds] = useState(() => new Set());
  const [pinInput, setPinInput] = useState('');

  // Active session timer
  const [activeSec, setActiveSec] = useState(0);
  useEffect(() => {
    if (!sessionUserId) return;
    const t = setInterval(() => setActiveSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [sessionUserId]);

  const me = useMemo(
    () => users.find((u) => u.id === sessionUserId && u.active) || null,
    [users, sessionUserId]
  );

  const byId = (id) => users.find((u) => u.id.toLowerCase() === String(id).trim().toLowerCase());

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  // Auth Handlers
  const handleLogin = (e) => {
    e.preventDefault();
    const found = users.find(
      (u) => u.username.toLowerCase() === loginUser.trim().toLowerCase() && u.password === loginPass
    );
    if (!found) return setLoginErr('Invalid username or password.');
    if (!found.active) return setLoginErr('Account suspended by Company Admin.');
    setLoginErr('');
    setSessionUserId(found.id);
    setActiveBox('inbox');
    setSelectedId(null);
    const others = users.filter((u) => u.id !== found.id && u.active);
    if (others.length) setChatPeerId(others[0].id);
    showToast(`Signed in as ${found.name} — Inbox`);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const idx = users.findIndex(
      (u) =>
        u.username.toLowerCase() === forgotForm.username.trim().toLowerCase() &&
        u.id.toUpperCase() === forgotForm.userId.trim().toUpperCase()
    );
    if (idx === -1) {
      setForgotStatus({ type: 'error', text: 'Username & Employee User ID do not match.' });
      return;
    }
    setUsers((prev) => prev.map((u, i) => (i === idx ? { ...u, password: forgotForm.newPass } : u)));
    setForgotStatus({ type: 'success', text: `Password reset for ${users[idx].name} (${users[idx].id})!` });
  };

  // Counts & Filtering
  const counts = useMemo(() => {
    if (!me) return {};
    const active = messages.filter((m) => !m.trashedBy.includes(me.id));
    const mine = active.filter((m) => m.toId === me.id || m.fromId === me.id);
    return {
      inbox: active.filter((m) => m.toId === me.id && !m.read).length,
      sent: active.filter((m) => m.fromId === me.id).length,
      drafts: drafts.filter((d) => d.ownerId === me.id).length,
      starred: active.filter((m) => m.starred && (m.toId === me.id || m.fromId === me.id)).length,
      trash: messages.filter((m) => m.trashedBy.includes(me.id)).length,
      New: mine.filter((m) => (m.docStatus || 'New') === 'New').length,
      Pending: mine.filter((m) => m.docStatus === 'Pending').length,
      Finished: mine.filter((m) => m.docStatus === 'Finished').length,
    };
  }, [me, messages, drafts]);

  const filteredItems = useMemo(() => {
    if (!me) return [];
    const q = searchQuery.trim().toLowerCase();
    if (activeBox === 'drafts') {
      return drafts.filter(
        (d) => d.ownerId === me.id && (!q || `${d.subject} ${d.toId}`.toLowerCase().includes(q))
      );
    }
    return messages.filter((m) => {
      const tr = m.trashedBy.includes(me.id);
      if (activeBox === 'trash') {
        if (!tr) return false;
      } else {
        if (tr) return false;
        if (activeBox === 'inbox' && m.toId !== me.id) return false;
        if (activeBox === 'sent' && m.fromId !== me.id) return false;
        if (activeBox === 'starred' && (!m.starred || (m.toId !== me.id && m.fromId !== me.id))) return false;
        if (activeBox.startsWith('folder:') && (m.folder !== activeBox.split(':')[1] || (m.toId !== me.id && m.fromId !== me.id))) return false;
        if (activeBox.startsWith('status:') && ((m.docStatus || 'New') !== activeBox.split(':')[1] || (m.toId !== me.id && m.fromId !== me.id))) return false;
      }
      if (q && !`${m.subject} ${m.body} ${m.fromId} ${m.toId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [me, activeBox, messages, drafts, searchQuery]);

  const selectedDoc = useMemo(() => messages.find((m) => m.id === selectedId) || null, [messages, selectedId]);

  // Compose Helpers
  const openCompose = (preset = {}) => {
    setComposeData({
      toId: preset.toId || '',
      subject: preset.subject || '',
      folder: preset.folder || 'Projects',
      docStatus: preset.docStatus || 'New',
      confidential: Boolean(preset.confidential),
      viewOnly: Boolean(preset.viewOnly),
      pin: '',
      body: preset.body ?? (me?.signature ? `\n\n--\n${me.signature}` : ''),
      attachments: preset.attachments ? [...preset.attachments] : [],
    });
    setComposeOpen(true);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const rec = byId(composeData.toId);
    if (!rec || !rec.active) return showToast(`Member "${composeData.toId}" not found`);
    const newMsg = {
      id: `m_${Date.now()}`,
      fromId: me.id,
      toId: rec.id,
      subject: composeData.subject.trim() || '(No subject)',
      body: composeData.body.trim(),
      folder: composeData.folder,
      docStatus: composeData.docStatus,
      confidential: composeData.confidential,
      viewOnly: composeData.viewOnly,
      pin: composeData.pin.trim(),
      starred: false,
      read: false,
      trashedBy: [],
      time: 'Just now',
      attachments: [...composeData.attachments],
    };
    try {
      const res = await fetch(`${API_BASE}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newMsg.subject,
          sender: newMsg.fromId,
          recipient: newMsg.toId,
          status: newMsg.docStatus.toLowerCase(),
          folder: newMsg.folder,
          body: newMsg.body,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        newMsg.apiId = created.id;
        newMsg.id = `api_${created.id}`;
      }
    } catch {
      // Fallback to local state if backend is unreachable
    }
    setMessages((prev) => [newMsg, ...prev]);
    if (editingDraftId) {
      setDrafts((prev) => prev.filter((d) => d.id !== editingDraftId));
      setEditingDraftId(null);
    }
    setComposeOpen(false);
    showToast(`Sent to ${rec.name} (${rec.id})!`);
  };

  const handleSaveDraft = () => {
    const d = {
      id: editingDraftId || `d_${Date.now()}`,
      ownerId: me.id,
      toId: composeData.toId.trim().toUpperCase(),
      subject: composeData.subject.trim(),
      body: composeData.body,
      folder: composeData.folder,
      confidential: composeData.confidential,
      time: 'Saved',
      attachments: [...composeData.attachments],
    };
    setDrafts((prev) => (editingDraftId ? prev.map((x) => (x.id === editingDraftId ? d : x)) : [d, ...prev]));
    setEditingDraftId(null);
    setComposeOpen(false);
    showToast('Saved to Drafts 📝');
  };

  // Chat Helpers
  const chatKey = (a, b) => [a, b].sort().join('_');
  const sendChatMessage = (payload) => {
    const k = chatKey(me.id, chatPeerId);
    setChats((prev) => ({ ...prev, [k]: [...(prev[k] || []), { fromId: me.id, ...payload }] }));
    setTimeout(() => {
      setChats((prev) => ({ ...prev, [k]: [...(prev[k] || []), { fromId: chatPeerId, text: 'Received in MyFile 👍' }] }));
      if (!chatOpen) setChatUnread(true);
    }, 800);
  };

  // Update User Helper
  const updateMe = (patch) => {
    setUsers((prev) => prev.map((u) => (u.id === me.id ? { ...u, ...patch } : u)));
  };

  // LOGIN SCREEN
  if (!me) {
    return (
      <section className="min-h-screen flex items-center justify-center p-4 bg-slate-100">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <FolderIcon className="w-12 h-12 shrink-0 rounded-xl shadow" />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">MyFile</h1>
              <p className="text-xs text-slate-500">Company-Only Document &amp; Message Portal</p>
            </div>
          </div>

          <div className="text-xs px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
            🔒 <strong>Authorized Company Access Only</strong> — Sign in with your company username and password.
          </div>

          {!showForgot ? (
            <form onSubmit={handleLogin} className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold">
                <span>Username</span>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="e.g. admin, maya, sam"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:border-blue-700"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>Password</span>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:border-blue-700"
                />
              </label>
              <div className="flex justify-end">
                <button type="button" onClick={() => setShowForgot(true)} className="text-xs font-semibold text-blue-700 hover:underline">
                  Forgot Password?
                </button>
              </div>
              {loginErr && <div className="text-xs p-2 rounded-lg border border-red-300 bg-red-50 text-red-700">{loginErr}</div>}
              <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-800 text-white font-bold text-sm hover:bg-blue-900">
                Sign In to Inbox
              </button>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-xs text-slate-500">Quick Demo Login (Password: <code>1234</code>):</p>
                <div className="flex flex-wrap gap-1.5">
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setLoginUser(u.username);
                        setLoginPass('1234');
                      }}
                      className="text-xs px-2.5 py-1 rounded-full border border-slate-300 bg-slate-50 hover:border-blue-700 font-semibold"
                    >
                      {u.username} ({u.id})
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <h2 className="text-sm font-bold">🔑 Reset Company Password</h2>
              <input
                type="text"
                placeholder="Username (e.g. maya)"
                value={forgotForm.username}
                onChange={(e) => setForgotForm({ ...forgotForm, username: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Employee User ID (e.g. EMP-102)"
                value={forgotForm.userId}
                onChange={(e) => setForgotForm({ ...forgotForm, userId: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="password"
                placeholder="New Password"
                value={forgotForm.newPass}
                onChange={(e) => setForgotForm({ ...forgotForm, newPass: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {forgotStatus.text && (
                <div className={`text-xs p-2 rounded-lg border ${forgotStatus.type === 'error' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'}`}>
                  {forgotStatus.text}
                </div>
              )}
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-800 text-white font-bold text-sm">Reset Password</button>
              <button type="button" onClick={() => setShowForgot(false)} className="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold">
                ← Back to Login
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  const hh = String(Math.floor(activeSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((activeSec % 3600) / 60)).padStart(2, '0');
  const ss = String(activeSec % 60).padStart(2, '0');

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50">
      {/* Top Bar */}
      <header className="h-14 shrink-0 bg-slate-900 text-white px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="sm:hidden px-2 py-1 rounded border border-slate-700 text-sm">☰</button>
          <FolderIcon className="w-8 h-8 rounded-lg" />
          <div className="leading-tight">
            <div className="font-extrabold text-sm">MyFile</div>
            <div className="text-[11px] text-blue-300">COMP-2026</div>
          </div>
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search messages, files, or User ID (EMP-102)..."
          className="hidden sm:block flex-1 max-w-md px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-xs text-white outline-none"
        />

        <div className="flex items-center gap-2">
          {me.role === 'admin' && (
            <button onClick={() => setAdminOpen(true)} className="px-2.5 py-1.5 rounded-full bg-amber-400 text-slate-900 text-xs font-bold">
              🛡️ Members
            </button>
          )}
          <span className="hidden md:inline-block px-2.5 py-1 rounded-full bg-slate-800 text-xs font-semibold">
            {me.name} ({me.id})
          </span>
          <button
            onClick={() => { setChatOpen(!chatOpen); setChatUnread(false); }}
            className="px-2.5 py-1.5 rounded-full bg-blue-600 text-xs font-bold relative"
          >
            💬 Chat
            {chatUnread && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500" />}
          </button>
          <button onClick={() => { setSessionUserId(null); setChatOpen(false); }} className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold">
            Sign Out
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar */}
        <aside className={`${sidebarOpen ? 'flex absolute inset-y-0 left-0' : 'hidden sm:flex'} w-60 shrink-0 bg-slate-50 border-r border-slate-200 p-3 flex-col gap-3 overflow-y-auto z-20`}>
          <button onClick={() => { setEditingDraftId(null); openCompose(); }} className="w-full py-2.5 px-3 rounded-xl bg-blue-800 text-white font-bold text-xs shadow">
            ✉️ Send Message / File
          </button>

          <nav className="space-y-0.5 text-xs font-semibold">
            {[
              ['inbox', '📥 Inbox', counts.inbox],
              ['sent', '📤 Sent', counts.sent],
              ['drafts', '📝 Drafts', counts.drafts],
              ['starred', '⭐ Starred', counts.starred],
              ['trash', '🗑️ Trash', counts.trash],
            ].map(([key, label, cnt]) => (
              <button
                key={key}
                onClick={() => { setActiveBox(key); setSelectedId(null); setSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg ${activeBox === key ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200/60'}`}
              >
                <span>{label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white text-[11px]">{cnt}</span>
              </button>
            ))}
          </nav>

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pt-1">Document Status</div>
          <nav className="space-y-0.5 text-xs font-semibold">
            {[
              ['status:New', '🆕 New Documents', counts.New],
              ['status:Pending', '⏳ Pending Documents', counts.Pending],
              ['status:Finished', '✅ Finished Documents', counts.Finished],
            ].map(([key, label, cnt]) => (
              <button
                key={key}
                onClick={() => { setActiveBox(key); setSelectedId(null); setSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg ${activeBox === key ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200/60'}`}
              >
                <span>{label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white text-[11px]">{cnt}</span>
              </button>
            ))}
          </nav>

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pt-1">Company Folders</div>
          <nav className="space-y-0.5 text-xs font-semibold">
            {['Projects', 'Finance', 'HR', 'Confidential'].map((f) => (
              <button
                key={f}
                onClick={() => { setActiveBox(`folder:${f}`); setSelectedId(null); setSidebarOpen(false); }}
                className={`w-full text-left px-3 py-1.5 rounded-lg ${activeBox === `folder:${f}` ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200/60'}`}
              >
                {f === 'Confidential' ? '🔒' : '📁'} {f}
              </button>
            ))}
          </nav>

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pt-1">Company &amp; Account</div>
          <nav className="space-y-0.5 text-xs font-semibold">
            <button onClick={() => { setActiveBox('about'); setSidebarOpen(false); }} className={`w-full text-left px-3 py-2 rounded-lg ${activeBox === 'about' ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200/60'}`}>
              🏢 About Company &amp; Employee
            </button>
            <button onClick={() => { setActiveBox('settings'); setSidebarOpen(false); }} className={`w-full text-left px-3 py-2 rounded-lg ${activeBox === 'settings' ? 'bg-blue-100 text-blue-800' : 'hover:bg-slate-200/60'}`}>
              ⚙️ Settings
            </button>
          </nav>

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pt-1">Directory (User ID)</div>
          <div className="space-y-1">
            {users.filter((u) => u.id !== me.id && u.active).map((u) => (
              <button
                key={u.id}
                onClick={() => openCompose({ toId: u.id })}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs hover:border-blue-700"
              >
                <span className="truncate font-semibold">{u.name}</span>
                <span className="font-mono text-blue-700 font-bold">{u.id}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-50">
          <div className="px-4 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between">
            <h2 className="text-sm font-bold capitalize">{activeBox.replace(':', ' • ')}</h2>
            <button onClick={() => showToast('Synced!')} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold">↻ Sync</button>
          </div>

          {activeBox === 'about' ? (
            /* ABOUT COMPANY & EMPLOYEE VIEW */
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold">🏢 About Our Company (<span className="text-blue-700">COMP-2026</span>)</h3>
                    <p className="text-xs text-slate-500">Enterprise document &amp; workflow hub tracking New, Pending, and Finished deliverables.</p>
                  </div>
                  <div className="text-xs px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 font-semibold">
                    📅 {new Date().toLocaleDateString()} • ⏱️ Active: <span className="font-mono text-blue-700">{hh}:{mm}:{ss}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => setActiveBox('status:New')} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-left hover:border-blue-600">
                    <div className="text-xs text-slate-500">🆕 New Documents</div>
                    <div className="text-xl font-extrabold text-blue-700 mt-1">{counts.New}</div>
                  </button>
                  <button onClick={() => setActiveBox('status:Pending')} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-left hover:border-amber-500">
                    <div className="text-xs text-slate-500">⏳ Pending Documents</div>
                    <div className="text-xl font-extrabold text-amber-600 mt-1">{counts.Pending}</div>
                  </button>
                  <button onClick={() => setActiveBox('status:Finished')} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-left hover:border-green-600">
                    <div className="text-xs text-slate-500">✅ Finished Documents</div>
                    <div className="text-xl font-extrabold text-green-600 mt-1">{counts.Finished}</div>
                  </button>
                </div>
              </section>

              {/* Employee Overview Flowchart */}
              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-bold">🔀 Employee Overview Flowchart</h3>
                <div className="overflow-x-auto">
                  <svg viewBox="0 0 760 96" className="w-full min-w-[640px] h-24">
                    {[
                      { title: '1. Status', val: (me.workStatus || 'Active').replace(/^[^\s]+\s/, ''), color: '#2563eb' },
                      { title: '2. Works', val: `${me.works?.length || 0} Tasks`, color: '#0ea5e9' },
                      { title: '3. Achievements', val: `${me.achievements?.length || 0} Badges`, color: '#16a34a' },
                      { title: '4. Attendance', val: `${(me.attendance || []).reduce((s, d) => s + d.hours, 0).toFixed(1)}h Active`, color: '#d97706' },
                      { title: '5. Resume', val: me.resume ? 'CV Uploaded ✓' : 'No CV', color: '#8b5cf6' },
                    ].map((n, i) => {
                      const x = 10 + i * 154;
                      return (
                        <g key={n.title}>
                          <rect x={x} y={16} width={132} height={64} rx={12} fill="#f8fafc" stroke={n.color} strokeWidth={2} />
                          <text x={x + 66} y={40} textAnchor="middle" fontSize={12} fontWeight={700} fill="#0f172a">{n.title}</text>
                          <text x={x + 66} y={61} textAnchor="middle" fontSize={12} fontWeight={600} fill="#64748b">{n.val}</text>
                          {i < 4 && <line x1={x + 132} y1={48} x2={x + 150} y2={48} stroke="#94a3b8" strokeWidth={2} />}
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Works */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-bold">💼 Employee Status &amp; Works</h3>
                    <select
                      value={me.workStatus}
                      onChange={(e) => updateMe({ workStatus: e.target.value })}
                      className="px-2.5 py-1 rounded-full border border-slate-200 text-xs font-bold"
                    >
                      <option>🟢 Working / Active</option>
                      <option>🟡 In Meeting</option>
                      <option>🔵 Remote</option>
                      <option>🔴 On Leave</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    {(me.works || []).map((w, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>{w.title}</span>
                          <span className="text-blue-700 font-mono">{w.progress}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={w.progress}
                          onChange={(e) => {
                            const next = [...me.works];
                            next[idx] = { ...w, progress: Number(e.target.value) };
                            updateMe({ works: next });
                          }}
                          className="w-full accent-blue-700"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Attendance Graph */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-bold">📊 Attendance &amp; Active Time Graph</h3>
                    <span className="text-xs font-semibold text-green-600">96% Attendance</span>
                  </div>
                  <svg viewBox="0 0 420 155" className="w-full h-40">
                    <line x1="26" y1="121" x2="412" y2="121" stroke="#e2e8f0" strokeWidth="1" />
                    {(me.attendance || []).map((d, i) => {
                      const x = 30 + i * 64;
                      const bh = Math.max(8, Math.round((d.hours / 10) * 100));
                      const y = 121 - bh;
                      return (
                        <g key={d.date}>
                          <rect x={x} y={y} width={34} height={bh} rx={6} fill="#2563eb" />
                          <text x={x + 17} y={y - 5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#0f172a">{d.hours}h</text>
                          <text x={x + 17} y={136} textAnchor="middle" fontSize={11} fill="#64748b">{d.day}</text>
                          <text x={x + 17} y={150} textAnchor="middle" fontSize={11} fill="#64748b">{d.date}</text>
                        </g>
                      );
                    })}
                  </svg>
                </section>

                {/* Achievements */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <h3 className="text-sm font-bold border-b border-slate-200 pb-2">🏆 Employee Achievements</h3>
                  {(me.achievements || []).map((a, i) => (
                    <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold">{a}</div>
                  ))}
                </section>

                {/* Resume */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-bold">📄 Employee Resume (CV)</h3>
                    <label className="px-2.5 py-1 rounded-lg bg-blue-800 text-white text-xs font-bold cursor-pointer">
                      ⬆️ Upload Resume
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files[0];
                          if (!f) return;
                          const rd = new FileReader();
                          rd.onload = () => {
                            updateMe({ resume: { name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB`, type: f.type || 'text/plain', dataUrl: rd.result } });
                            showToast('Resume uploaded!');
                          };
                          rd.readAsDataURL(f);
                        }}
                      />
                    </label>
                  </div>
                  {me.resume && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold">📄 {me.resume.name}</div>
                        <div className="text-slate-500">{me.resume.size} • Verified Employee CV</div>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => setPreviewItem({ att: me.resume, viewOnly: false })} className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold">👁️ Preview</button>
                        <a href={me.resume.dataUrl} download={me.resume.name} className="px-2.5 py-1 rounded-lg bg-blue-800 text-white font-bold">⬇️ Download</a>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : activeBox === 'settings' ? (
            /* SETTINGS VIEW */
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl">
                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-bold border-b border-slate-200 pb-2">👤 About My Account</h3>
                  <div className="p-2.5 rounded-lg bg-blue-50 text-xs font-semibold text-blue-900">
                    Employee ID: {me.id} • {me.role.toUpperCase()} • COMP-2026
                  </div>
                  <label className="block text-xs font-semibold space-y-1">
                    <span>Full Name</span>
                    <input value={me.name} onChange={(e) => updateMe({ name: e.target.value })} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  </label>
                  <label className="block text-xs font-semibold space-y-1">
                    <span>Department</span>
                    <input value={me.dept} onChange={(e) => updateMe({ dept: e.target.value })} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  </label>
                  <label className="block text-xs font-semibold space-y-1">
                    <span>Email Signature</span>
                    <textarea rows={2} value={me.signature} onChange={(e) => updateMe({ signature: e.target.value })} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  </label>
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-bold border-b border-slate-200 pb-2">✨ Workspace Preferences</h3>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={me.outOfOffice} onChange={(e) => updateMe({ outOfOffice: e.target.checked })} />
                    <span>🏖️ Out-of-Office Auto-Reply</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={me.compactMode} onChange={(e) => updateMe({ compactMode: e.target.checked })} />
                    <span>📋 Compact Inbox List</span>
                  </label>
                  <button
                    onClick={() => {
                      const blob = new Blob([JSON.stringify(messages, null, 2)], { type: 'application/json' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `myfile-${me.id}.json`;
                      a.click();
                      showToast('Exported JSON!');
                    }}
                    className="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                  >
                    ⬇️ Export My Data (JSON)
                  </button>
                </section>
              </div>
            </div>
          ) : (
            /* MAIL SPLIT VIEW */
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
              <div className="md:col-span-5 border-r border-slate-200 overflow-y-auto bg-white">
                {filteredItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">No items in this view.</div>
                ) : (
                  filteredItems.map((item) => {
                    if (activeBox === 'drafts') {
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setEditingDraftId(item.id);
                            openCompose(item);
                          }}
                          className="p-3 border-b border-slate-200 cursor-pointer hover:bg-slate-50 space-y-1"
                        >
                          <div className="flex justify-between text-xs">
                            <span className="font-bold text-amber-600">📝 DRAFT {item.toId ? `→ ${item.toId}` : ''}</span>
                            <span className="text-slate-400">{item.time}</span>
                          </div>
                          <div className="text-xs font-bold truncate">{item.subject || '(No subject)'}</div>
                        </div>
                      );
                    }
                    const peer = activeBox === 'sent' ? byId(item.toId) : byId(item.fromId);
                    const unread = item.toId === me.id && !item.read;
                    const stIcon = item.docStatus === 'Finished' ? '✅' : item.docStatus === 'Pending' ? '⏳' : '🆕';
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          if (unread) {
                            setMessages((prev) => prev.map((m) => (m.id === item.id ? { ...m, read: true } : m)));
                          }
                        }}
                        className={`${me.compactMode ? 'py-2 px-3' : 'p-3'} border-b border-slate-200 cursor-pointer hover:bg-slate-50 ${selectedId === item.id ? 'bg-blue-50' : ''} ${unread ? 'border-l-4 border-l-blue-700' : ''}`}
                      >
                        <div className="flex justify-between text-xs">
                          <span className="font-bold truncate">
                            {activeBox === 'sent' ? 'To: ' : ''}
                            {peer ? peer.name : item.fromId} ({activeBox === 'sent' ? item.toId : item.fromId})
                          </span>
                          <span className="text-slate-400 shrink-0">{item.time}</span>
                        </div>
                        <div className="text-xs font-semibold truncate mt-0.5">
                          {item.pin ? '🔐 ' : ''}{item.confidential ? '🔒 ' : ''}{item.starred ? '⭐ ' : ''}{item.subject}
                        </div>
                        <div className="flex justify-between items-center mt-1 text-[11px] text-slate-500">
                          <span>📎 {item.attachments.length} • {stIcon} {item.docStatus || 'New'}</span>
                          <span>📁 {item.folder}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Detail Pane */}
              <div className="hidden md:block md:col-span-7 overflow-y-auto p-6 bg-slate-50">
                {!selectedDoc ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
                    <div className="text-4xl">📁</div>
                    <h3 className="text-sm font-bold text-slate-700">Select a company message</h3>
                    <p className="text-xs max-w-xs">Click any message to read, unlock PIN-protected files, or preview documents.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => setMessages((prev) => prev.map((m) => (m.id === selectedDoc.id ? { ...m, starred: !m.starred } : m)))}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        >
                          {selectedDoc.starred ? '⭐ Starred' : '☆ Star'}
                        </button>
                        <select
                          value={selectedDoc.docStatus || 'New'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMessages((prev) => prev.map((m) => (m.id === selectedDoc.id ? { ...m, docStatus: val } : m)));
                            showToast(`Marked as ${val}`);
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        >
                          <option value="New">🆕 New</option>
                          <option value="Pending">⏳ Pending</option>
                          <option value="Finished">✅ Finished</option>
                        </select>
                        <button
                          onClick={() => {
                            const inTrash = selectedDoc.trashedBy.includes(me.id);
                            if (inTrash) {
                              if (selectedDoc.apiId) {
                                fetch(`${API_BASE}/items/${selectedDoc.apiId}`, { method: 'DELETE' }).catch(() => {});
                              }
                              setMessages((prev) => prev.filter((m) => m.id !== selectedDoc.id));
                              showToast('Deleted forever');
                            } else {
                              setMessages((prev) => prev.map((m) => (m.id === selectedDoc.id ? { ...m, trashedBy: [...m.trashedBy, me.id] } : m)));
                              showToast('Moved to Trash');
                            }
                            setSelectedId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-red-300 text-red-600 bg-white text-xs font-semibold"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-extrabold">{selectedDoc.subject}</h2>
                      {selectedDoc.confidential && <span className="px-2 py-0.5 rounded bg-red-600 text-white text-xs font-bold">🔒 CONFIDENTIAL</span>}
                    </div>

                    {selectedDoc.pin && !unlockedIds.has(selectedDoc.id) ? (
                      <div className="p-6 rounded-xl bg-white border border-dashed border-blue-700 text-center space-y-2">
                        <div className="text-3xl">🔐</div>
                        <h4 className="text-sm font-bold">PIN-Protected Document</h4>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (pinInput.trim() === selectedDoc.pin) {
                              setUnlockedIds((prev) => new Set(prev).add(selectedDoc.id));
                              setPinInput('');
                              showToast('Unlocked 🔓');
                            } else showToast('Incorrect PIN');
                          }}
                          className="flex justify-center gap-2 pt-1"
                        >
                          <input type="password" maxLength={4} value={pinInput} onChange={(e) => setPinInput(e.target.value)} placeholder="4-digit PIN" className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-center" />
                          <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-800 text-white text-xs font-bold">Unlock</button>
                        </form>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="text-sm leading-relaxed whitespace-pre-wrap bg-white border border-slate-200 rounded-xl p-4">{selectedDoc.body}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedDoc.attachments.map((att, idx) => (
                            <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                              <div className="font-bold truncate">📄 {att.name} <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">v{att.version || 1}</span></div>
                              <div className="text-slate-500">{att.size} {selectedDoc.viewOnly ? '• 👁️ View-Only' : ''}</div>
                              <div className="flex gap-1.5">
                                <button onClick={() => setPreviewItem({ att, viewOnly: selectedDoc.viewOnly })} className="px-2 py-1 rounded border border-slate-300 font-semibold">👁️ Preview</button>
                                {!selectedDoc.viewOnly && <a href={att.dataUrl} download={att.name} className="px-2 py-1 rounded border border-slate-300 font-semibold">⬇️ Download</a>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Chat Dock */}
      {chatOpen && (
        <aside className="fixed right-3 bottom-0 w-80 h-96 bg-white border border-slate-200 rounded-t-2xl shadow-2xl flex flex-col z-40">
          <div className="px-3 py-2.5 bg-blue-800 text-white rounded-t-2xl flex items-center justify-between text-xs font-bold">
            <span>💬 Company Chat Box</span>
            <button onClick={() => setChatOpen(false)}>✕</button>
          </div>
          <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-xs">
            <span>Colleague:</span>
            <select value={chatPeerId} onChange={(e) => setChatPeerId(e.target.value)} className="flex-1 px-2 py-1 rounded border border-slate-300 bg-white text-xs">
              {users.filter((u) => u.id !== me.id && u.active).map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.id})</option>
              ))}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {(chats[chatKey(me.id, chatPeerId)] || []).map((m, i) => (
              <div key={i} className={`max-w-[82%] p-2 rounded-xl ${m.fromId === me.id ? 'ml-auto bg-blue-800 text-white' : 'bg-slate-100'}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              sendChatMessage({ text: chatInput.trim() });
              setChatInput('');
            }}
            className="p-2 border-t border-slate-200 flex items-center gap-1.5"
          >
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Message by User ID..." className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs outline-none" />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-800 text-white text-xs font-bold">Send</button>
          </form>
        </aside>
      )}

      {/* Compose Modal */}
      {composeOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-white rounded-2xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">✉️ Send Company Message / File</h3>
              <button onClick={() => setComposeOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSendMessage} className="space-y-3">
              <input value={composeData.toId} onChange={(e) => setComposeData({ ...composeData, toId: e.target.value })} placeholder="Recipient Employee ID (e.g. EMP-102)" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <div className="grid grid-cols-3 gap-2">
                <input value={composeData.subject} onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })} placeholder="Subject" className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                <select value={composeData.folder} onChange={(e) => setComposeData({ ...composeData, folder: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs">
                  <option>Projects</option><option>Finance</option><option>HR</option><option>Confidential</option>
                </select>
                <select value={composeData.docStatus} onChange={(e) => setComposeData({ ...composeData, docStatus: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs">
                  <option value="New">🆕 New</option><option value="Pending">⏳ Pending</option><option value="Finished">✅ Finished</option>
                </select>
              </div>
              <div className="flex gap-4 text-xs font-semibold">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={composeData.confidential} onChange={(e) => setComposeData({ ...composeData, confidential: e.target.checked })} /> 🔒 Confidential</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={composeData.viewOnly} onChange={(e) => setComposeData({ ...composeData, viewOnly: e.target.checked })} /> 👁️ View-Only</label>
              </div>
              <input maxLength={4} value={composeData.pin} onChange={(e) => setComposeData({ ...composeData, pin: e.target.value })} placeholder="Optional 4-Digit PIN" className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <textarea rows={3} value={composeData.body} onChange={(e) => setComposeData({ ...composeData, body: e.target.value })} placeholder="Write your message..." className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={handleSaveDraft} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold">📝 Save Draft</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-800 text-white text-xs font-bold">Send Message</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Modal */}
      {adminOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-white rounded-2xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">🛡️ Company Member Management</h3>
              <button onClick={() => setAdminOpen(false)}>✕</button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setUsers((prev) => [...prev, { ...newMember, id: newMember.id.toUpperCase(), role: 'member', active: true, works: [], achievements: [], attendance: [] }]);
                setNewMember({ name: '', id: '', dept: '', username: '', password: '' });
                showToast('Member added!');
              }}
              className="grid grid-cols-2 gap-2 pb-3 border-b border-slate-200"
            >
              <input value={newMember.name} onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} placeholder="Full Name" required className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={newMember.id} onChange={(e) => setNewMember({ ...newMember, id: e.target.value })} placeholder="User ID (EMP-104)" required className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={newMember.dept} onChange={(e) => setNewMember({ ...newMember, dept: e.target.value })} placeholder="Department" required className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input value={newMember.username} onChange={(e) => setNewMember({ ...newMember, username: e.target.value })} placeholder="Username" required className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <input type="password" value={newMember.password} onChange={(e) => setNewMember({ ...newMember, password: e.target.value })} placeholder="Temp Password" required className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
              <button type="submit" className="col-span-2 py-2 rounded-lg bg-blue-800 text-white text-xs font-bold">+ Add Company Member</button>
            </form>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-2 rounded-lg border border-slate-200 text-xs">
                  <div><strong>{u.name}</strong> ({u.id}) • {u.dept}</div>
                  {u.role === 'admin' ? <span className="font-bold">Admin</span> : (
                    <button onClick={() => setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x)))} className="px-2 py-1 rounded border border-slate-300">
                      {u.active ? 'Suspend' : 'Activate'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-xl bg-white rounded-2xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{previewItem.att.name}</h3>
              <button onClick={() => setPreviewItem(null)}>✕</button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs max-h-80 overflow-auto">
              <pre className="whitespace-pre-wrap">{decodeURIComponent(previewItem.att.dataUrl.split(',')[1] || '')}</pre>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold shadow-lg z-50">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
