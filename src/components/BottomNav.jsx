import { useNavigate, useLocation } from 'react-router-dom'

const tabs = [
  { path: '/dashboard', label: 'Home', icon: (active) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'var(--gold-light)' : 'rgba(255,255,255,0.4)'}>
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
      <polyline points="9,22 9,12 15,12 15,22" fill="none" stroke={active ? 'var(--gold-light)' : 'rgba(255,255,255,0.4)'} strokeWidth="1.5"/>
    </svg>
  )},
  { path: '/wallet', label: 'Wallet', icon: (active) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? 'var(--gold-light)' : 'rgba(255,255,255,0.4)'} strokeWidth="1.8">
      <rect x="1" y="4" width="22" height="16" rx="2"/>
      <line x1="1" y1="10" x2="23" y2="10"/>
      <circle cx="17" cy="15" r="1.5" fill={active ? 'var(--gold-light)' : 'rgba(255,255,255,0.4)'} stroke="none"/>
    </svg>
  )},
  { path: '/create-event', label: 'New Event', icon: (active) => (
    <div style={{
      width: 42, height: 42, borderRadius: '50%',
      background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      marginTop: -20, boxShadow: '0 4px 16px rgba(212,160,23,0.5)',
      border: '3px solid var(--green)',
    }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.5">
        <line x1="12" y1="5" x2="12" y2="19"/>
        <line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
    </div>
  )},
]

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()

  // Only show on app pages, not spray page or auth
  const hidden = ['/auth', '/onboarding'].some(p => location.pathname.startsWith(p))
    || location.pathname.startsWith('/spray/')
  if (hidden) return null

  return (
    <div style={{
      display: 'none',
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 200,
      background: 'var(--green)',
      borderTop: '1px solid rgba(212,160,23,0.2)',
      padding: '8px 0 calc(8px + env(safe-area-inset-bottom, 0px))',
    }} className="bottom-nav">
      {tabs.map(tab => {
        const active = location.pathname === tab.path
        return (
          <button key={tab.path} onClick={() => navigate(tab.path)} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0',
          }}>
            {tab.icon(active)}
            {tab.path !== '/create-event' && (
              <span style={{ fontSize: 10, color: active ? 'var(--gold-light)' : 'rgba(255,255,255,0.4)', fontWeight: active ? 600 : 400 }}>
                {tab.label}
              </span>
            )}
          </button>
        )
      })}

      <style>{`
        @media (max-width: 768px) {
          .bottom-nav { display: flex !important; }
        }
      `}</style>
    </div>
  )
}
