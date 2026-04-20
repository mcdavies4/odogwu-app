import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { anchor } from '../lib/anchor'
import Nav from '../components/Nav'
import { supabase } from '../lib/supabase'

export default function WalletPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [balance, setBalance] = useState(null)
  const [virtualAccount, setVirtualAccount] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview') // overview | fund | withdraw | history
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', bankCode: '', accountNumber: '', accountName: '' })
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [copiedField, setCopiedField] = useState('')

  useEffect(() => {
    if (profile?.anchor_account_id) fetchWallet()
    else setLoading(false)
  }, [profile])

  async function fetchWallet() {
    setLoading(true)
    try {
      const [balRes, vaRes, txRes] = await Promise.all([
        anchor.getBalance(profile.anchor_account_id),
        anchor.getVirtualAccount(profile.anchor_account_id),
        anchor.getTransactions(profile.anchor_account_id),
      ])
      setBalance(balRes?.data?.availableBalance || balRes?.availableBalance || 0)
      const va = vaRes?.data?.[0] || vaRes?.[0] || null
      setVirtualAccount(va)
      setTransactions(txRes?.data || txRes || [])
    } catch {}
    setLoading(false)
  }

  function copy(text, field) {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(''), 2000)
  }

  if (!profile?.anchor_account_id) return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 480, margin: '80px auto', padding: 24, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔐</div>
        <h2 style={{ fontSize: 22, color: 'var(--green)', marginBottom: 8 }}>Wallet not set up</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Complete your profile to create your wallet</p>
        <button className="btn-primary" onClick={() => navigate('/onboarding')}>Set up wallet →</button>
      </div>
    </div>
  )

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'fund', label: 'Fund Wallet' },
    { id: 'history', label: 'Transactions' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 24px' }} className="fade-in">
        <h1 style={{ fontSize: 28, color: 'var(--green)', marginBottom: 6 }}>My Wallet</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>Powered by Anchor</p>

        {/* Balance card */}
        <div style={{ background: 'var(--green)', borderRadius: 24, padding: 28, marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: '50%', background: 'rgba(212,160,23,0.08)' }} />
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 6 }}>Available Balance</p>
          <div style={{ fontFamily: 'Syne', fontSize: 44, fontWeight: 800, color: 'var(--gold-light)' }}>
            {loading ? '...' : `₦${((balance || 0) / 100).toLocaleString()}`}
          </div>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 6 }}>
            {profile?.anchor_account_id ? `Account: ${profile.anchor_account_id.slice(0, 8)}...` : ''}
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', background: '#f0ece4', borderRadius: 14, padding: 4, marginBottom: 24, gap: 4 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: '10px', borderRadius: 11, fontSize: 14, fontWeight: 500, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
              background: tab === t.id ? 'white' : 'transparent',
              color: tab === t.id ? 'var(--green)' : 'var(--text-muted)',
              boxShadow: tab === t.id ? 'var(--shadow)' : 'none',
            }}>{t.label}</button>
          ))}
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#dc2626', fontSize: 14 }}>{error}</div>}
        {success && <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#16a34a', fontSize: 14 }}>{success}</div>}

        {/* Overview tab */}
        {tab === 'overview' && (
          <div className="card" style={{ borderRadius: 20 }}>
            <h3 style={{ fontSize: 17, color: 'var(--green)', marginBottom: 16 }}>Account Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Account Name', value: `${profile?.first_name} ${profile?.last_name}` },
                { label: 'Anchor Account ID', value: profile?.anchor_account_id, copy: 'accountId' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{item.label}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{item.value}</span>
                    {item.copy && (
                      <button onClick={() => copy(item.value, item.copy)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-muted)' }}>
                        {copiedField === item.copy ? '✓' : '⎘'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fund Wallet tab */}
        {tab === 'fund' && (
          <div className="card" style={{ borderRadius: 20 }}>
            <h3 style={{ fontSize: 17, color: 'var(--green)', marginBottom: 8 }}>Fund Your Wallet</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
              Transfer money to the account below. It reflects in your wallet instantly.
            </p>

            {loading ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>Loading virtual account...</p>
            ) : virtualAccount ? (
              <div style={{ background: 'var(--gold-pale)', border: '1px solid var(--border-gold)', borderRadius: 16, padding: 20 }}>
                {[
                  { label: 'Bank', value: virtualAccount.bankName || virtualAccount.bank_name || 'Providus Bank' },
                  { label: 'Account Number', value: virtualAccount.accountNumber || virtualAccount.account_number, copy: 'accNum' },
                  { label: 'Account Name', value: virtualAccount.accountName || virtualAccount.account_name || `${profile?.first_name} ${profile?.last_name}` },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.label}</span>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{item.value}</span>
                      {item.copy && (
                        <button onClick={() => copy(item.value, item.copy)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--green)', fontWeight: 500, fontSize: 12 }}>
                          {copiedField === item.copy ? '✓ Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                <p>Virtual account not available yet.</p>
                <p style={{ fontSize: 13, marginTop: 8 }}>Contact support or check back shortly.</p>
              </div>
            )}
          </div>
        )}

        {/* History tab */}
        {tab === 'history' && (
          <div className="card" style={{ borderRadius: 20, padding: 0, overflow: 'hidden' }}>
            {loading ? (
              <p style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Loading transactions...</p>
            ) : transactions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
                <p>No transactions yet</p>
              </div>
            ) : (
              transactions.map((tx, i) => {
                const isCredit = (tx.type || tx.transactionType || '').toLowerCase().includes('credit') || tx.amount > 0
                return (
                  <div key={tx.id || i} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{tx.narration || tx.description || 'Transaction'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        {new Date(tx.createdAt || tx.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                    <div style={{ fontFamily: 'Syne', fontWeight: 700, color: isCredit ? '#16a34a' : '#dc2626', fontSize: 15 }}>
                      {isCredit ? '+' : '-'}₦{((Math.abs(tx.amount) || 0) / 100).toLocaleString()}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}
