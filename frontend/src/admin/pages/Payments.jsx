import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import './approvals.css'
import './wallet.css'

const TABS = [
  { id: 'pending', label: 'Pending requests' },
  { id: 'paid', label: 'Paid' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'accounts', label: 'Wallets' },
  { id: 'settings', label: 'Earning settings' },
]
const OWNER_LABEL = { user: 'User', reporter: 'Reporter' }

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—')

/** /admin/payments: wallet withdrawal requests, balances and earning rates. */
function Payments() {
  const [tab, setTab] = useState('pending')
  const [pendingCount, setPendingCount] = useState(null)

  return (
    <section className="admin-panel">
      <h2>Wallet &amp; Payouts</h2>
      <p className="admin-muted">
        Users and reporters earn money into their wallet from the views on their published news. They ask
        for a withdrawal; you send the money to their bank account yourself and close the request with the UTR.
      </p>
      <nav className="apv-tabs">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'pending' && pendingCount > 0 && <span className="apv-tab-count is-pending">{pendingCount}</span>}
          </button>
        ))}
      </nav>
      {['pending', 'paid', 'rejected'].includes(tab) && (
        <Withdrawals key={tab} status={tab} onCount={tab === 'pending' ? setPendingCount : undefined} />
      )}
      {tab === 'accounts' && <Accounts />}
      {tab === 'settings' && <EarningSettings />}
    </section>
  )
}

function Withdrawals({ status, onCount }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  const load = useCallback(
    () =>
      adminApi
        .getWithdrawals(status)
        .then((res) => {
          setList(res.withdrawals)
          onCount?.(res.withdrawals.length)
        })
        .catch((err) => setError(err.message)),
    [status, onCount],
  )

  useEffect(() => {
    load()
  }, [load])

  if (error) return <div className="admin-banner is-error">{error}</div>
  if (!list) return <p className="admin-muted">Loading...</p>
  if (list.length === 0) return <p className="admin-muted">No {status} withdrawal requests.</p>

  return (
    <div className="adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th>Requested</th>
            <th>Name</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Bank</th>
            {status !== 'pending' && <th>{status === 'paid' ? 'UTR' : 'Reason'}</th>}
            {status !== 'pending' && <th>Closed</th>}
            {status === 'pending' && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {list.map((w) => (
            <tr key={w.id}>
              <td>{when(w.createdAt)}</td>
              <td><strong>{w.ownerName || w.ownerId}</strong><br /><small className="admin-muted">{w.ownerId}</small></td>
              <td><span className="adm-pill is-zone">{OWNER_LABEL[w.ownerType]}</span></td>
              <td><strong>{rupees(w.amount)}</strong></td>
              <td>{w.bank?.bankName} • A/c XXXX{String(w.bank?.accountNumber || '').slice(-4)}</td>
              {status !== 'pending' && <td>{status === 'paid' ? w.utr : w.adminNote}</td>}
              {status !== 'pending' && <td>{when(w.reviewedAt)}</td>}
              {status === 'pending' && (
                <td>
                  <button type="button" className="admin-btn-primary" onClick={() => setOpen(w)}>Review &amp; pay</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {open && (
        <PayDialog
          withdrawal={open}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null)
            load()
          }}
        />
      )}
    </div>
  )
}

/** Bank details to send the money to, the person's wallet history, then Paid (with UTR) or Reject. */
function PayDialog({ withdrawal: w, onClose, onDone }) {
  const [account, setAccount] = useState(null)
  const [utr, setUtr] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    adminApi
      .getWalletAccount(w.ownerType, w.ownerId)
      .then(setAccount)
      .catch((err) => setError(err.message))
  }, [w])

  const review = async (action) => {
    if (action === 'reject' && !note.trim()) return setError('Write the reason for rejecting in the note')
    if (action === 'pay' && !window.confirm(`Have you sent ${rupees(w.amount)} to ${w.bank?.accountHolderName}? This cannot be undone.`)) return
    setBusy(true)
    setError('')
    try {
      await adminApi.reviewWithdrawal(w.id, { action, utr, note })
      onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const bank = w.bank || {}
  const rows = [
    ['Account holder', bank.accountHolderName],
    ['Account number', bank.accountNumber],
    ['IFSC', bank.ifscCode],
    ['Bank', bank.bankName],
    ['Account type', bank.accountType],
  ]

  return (
    <div className="wlt-backdrop" onClick={onClose}>
      <div className="wlt-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <header className="wlt-dialog-head">
          <div>
            <h3>{rupees(w.amount)} to {w.ownerName}</h3>
            <small className="admin-muted">{OWNER_LABEL[w.ownerType]} {w.ownerId} • requested {when(w.createdAt)}</small>
          </div>
          <button type="button" className="admin-btn-ghost" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <h4>Send the money to</h4>
        <dl className="wlt-bank">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value || '—'}
                {value && (
                  <button type="button" className="wlt-copy" onClick={() => navigator.clipboard?.writeText(value)} title="Copy">⧉</button>
                )}
              </dd>
            </div>
          ))}
        </dl>

        <h4>Wallet</h4>
        {!account ? (
          <p className="admin-muted">Loading...</p>
        ) : (
          <>
            <div className="wlt-stats">
              <div><span>Earned</span><strong>{rupees(account.earned)}</strong></div>
              <div><span>Withdrawn</span><strong>{rupees(account.withdrawn)}</strong></div>
              <div><span>This request</span><strong>{rupees(account.pending)}</strong></div>
              <div><span>Balance left</span><strong>{rupees(account.balance)}</strong></div>
            </div>
            <p className="admin-muted">
              KYC: <strong>{account.owner.kycStatus}</strong> • {account.txns.filter((t) => t.type === 'earning').length} earnings •{' '}
              {account.withdrawals.filter((x) => x.status === 'paid').length} earlier payouts
            </p>
          </>
        )}

        <div className="wlt-form">
          <label>
            <span>UTR / transaction reference (needed to mark paid)</span>
            <input value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 412345678901" maxLength={60} />
          </label>
          <label>
            <span>Note (shown to them; needed to reject)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional for paid" maxLength={300} />
          </label>
        </div>
        {error && <div className="admin-banner is-error">{error}</div>}
        <footer className="wlt-dialog-foot">
          <button type="button" className="admin-btn-ghost" disabled={busy} onClick={() => review('reject')}>Reject</button>
          <button type="button" className="admin-btn-primary" disabled={busy || !utr.trim()} onClick={() => review('pay')}>
            {busy ? 'Saving...' : 'Mark as paid'}
          </button>
        </footer>
      </div>
    </div>
  )
}

function Accounts() {
  const [accounts, setAccounts] = useState(null)
  const [error, setError] = useState('')
  const [type, setType] = useState('all')
  const [open, setOpen] = useState(null)

  const load = useCallback(
    () =>
      adminApi
        .getWalletAccounts()
        .then((res) => setAccounts(res.accounts))
        .catch((err) => setError(err.message)),
    [],
  )

  useEffect(() => {
    load()
  }, [load])

  if (error) return <div className="admin-banner is-error">{error}</div>
  if (!accounts) return <p className="admin-muted">Loading...</p>
  const shown = accounts.filter((a) => type === 'all' || a.ownerType === type)

  return (
    <>
      <div className="wlt-filter">
        {['all', 'user', 'reporter'].map((t) => (
          <button key={t} type="button" className={type === t ? 'is-active' : ''} onClick={() => setType(t)}>
            {t === 'all' ? 'All' : `${OWNER_LABEL[t]}s`}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="admin-muted">No wallet activity yet. Wallets appear once someone earns from views.</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Earned</th>
                <th>Withdrawn</th>
                <th>Pending</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={`${a.ownerType}:${a.ownerId}`} className="is-clickable" onClick={() => setOpen(a)}>
                  <td><strong>{a.name || a.ownerId}</strong><br /><small className="admin-muted">{a.ownerId} • {a.phone}</small></td>
                  <td><span className="adm-pill is-zone">{OWNER_LABEL[a.ownerType]}</span></td>
                  <td>{rupees(a.earned)}</td>
                  <td>{rupees(a.withdrawn)}</td>
                  <td>{rupees(a.pending)}</td>
                  <td><strong>{rupees(a.balance)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <AccountDialog
          type={open.ownerType}
          id={open.ownerId}
          onClose={() => setOpen(null)}
          onChanged={load}
        />
      )}
    </>
  )
}

/** One wallet's history plus a manual credit / debit. */
function AccountDialog({ type, id, onClose, onChanged }) {
  const [account, setAccount] = useState(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () => adminApi.getWalletAccount(type, id).then(setAccount).catch((err) => setError(err.message)),
    [type, id],
  )
  useEffect(() => {
    load()
  }, [load])

  const adjust = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await adminApi.adjustWallet(type, id, Number(amount), note)
      setAmount('')
      setNote('')
      await load()
      onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const history = account
    ? [
        ...account.txns.map((t) => ({ ...t, kind: t.type })),
        ...account.withdrawals.map((w) => ({ ...w, kind: 'withdrawal', amount: -w.amount, note: w.utr ? `UTR ${w.utr}` : w.adminNote })),
      ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    : []

  return (
    <div className="wlt-backdrop" onClick={onClose}>
      <div className="wlt-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <header className="wlt-dialog-head">
          <div>
            <h3>{account?.owner.name || id}</h3>
            <small className="admin-muted">{OWNER_LABEL[type]} {id}{account && ` • KYC ${account.owner.kycStatus}`}</small>
          </div>
          <button type="button" className="admin-btn-ghost" onClick={onClose} aria-label="Close">✕</button>
        </header>
        {account && (
          <div className="wlt-stats">
            <div><span>Earned</span><strong>{rupees(account.earned)}</strong></div>
            <div><span>Withdrawn</span><strong>{rupees(account.withdrawn)}</strong></div>
            <div><span>Pending</span><strong>{rupees(account.pending)}</strong></div>
            <div><span>Balance</span><strong>{rupees(account.balance)}</strong></div>
          </div>
        )}

        <h4>Add or deduct money</h4>
        <form className="wlt-form is-row" onSubmit={adjust}>
          <input required type="number" step="0.01" placeholder="₹ amount (−50 to deduct)" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input required placeholder="Reason, e.g. bonus / correction" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit" className="admin-btn-secondary" disabled={busy}>Save</button>
        </form>
        {error && <div className="admin-banner is-error">{error}</div>}

        <h4>History</h4>
        {account && history.length === 0 && <p className="admin-muted">No entries.</p>}
        <div className="wlt-history">
          {history.map((h) => (
            <div key={h.id} className="wlt-history-row">
              <div>
                <strong>{h.kind === 'earning' ? 'Earned from views' : h.kind === 'adjustment' ? 'Admin adjustment' : 'Withdrawal'}</strong>
                <small>{when(h.createdAt)}{h.note && ` • ${h.note}`}</small>
              </div>
              <div className="wlt-history-amt">
                <strong className={h.amount < 0 ? 'is-debit' : 'is-credit'}>{h.amount < 0 ? '−' : '+'}{rupees(Math.abs(h.amount))}</strong>
                {h.kind === 'withdrawal' && <span className={`adm-pill is-${h.status}`}>{h.status}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const ROLE_COPY = {
  user: { title: 'Users (citizen news)', hint: 'For news sent by app users and approved by you.' },
  reporter: { title: 'Reporters', hint: 'For news uploaded by reporters and approved by you.' },
}

function EarningSettings() {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    adminApi
      .getWalletSettings()
      .then((res) => setSettings(res.settings))
      .catch((err) => setError(err.message))
  }, [])

  if (!settings) return error ? <div className="admin-banner is-error">{error}</div> : <p className="admin-muted">Loading...</p>

  const set = (role, key) => (e) => {
    const value = key === 'enabled' ? e.target.checked : e.target.value
    setSaved(false)
    setSettings({ ...settings, [role]: { ...settings[role], [key]: value } })
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await adminApi.saveWalletSettings(settings)
      setSettings(res.settings)
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save}>
      <div className="wlt-settings">
        {['user', 'reporter'].map((role) => {
          const r = settings[role]
          return (
            <fieldset key={role} className="wlt-rate">
              <legend>{ROLE_COPY[role].title}</legend>
              <p className="admin-muted">{ROLE_COPY[role].hint}</p>
              <label className="wlt-switch">
                <input type="checkbox" checked={r.enabled} onChange={set(role, 'enabled')} />
                <span>Earning from views is {r.enabled ? 'ON' : 'OFF'}</span>
              </label>
              <div className="wlt-rate-line">
                <span>Every</span>
                <input type="number" min="1" step="1" required value={r.views} onChange={set(role, 'views')} />
                <span>unique views pays</span>
                <span className="wlt-rupee">₹</span>
                <input type="number" min="0.01" step="0.01" required value={r.amount} onChange={set(role, 'amount')} />
              </div>
              <label className="wlt-form">
                <span>Minimum withdrawal (₹)</span>
                <input type="number" min="1" step="0.01" required value={r.minWithdrawal} onChange={set(role, 'minWithdrawal')} />
              </label>
              {Number(r.views) > 0 && Number(r.amount) > 0 && (
                <p className="wlt-example">
                  Example: a news with {(Number(r.views) * 2.5).toLocaleString('en-IN')} unique views has earned{' '}
                  {rupees(Number(r.amount) * 2)} (only full blocks of {Number(r.views).toLocaleString('en-IN')} pay).
                </p>
              )}
            </fieldset>
          )
        })}
      </div>
      <p className="admin-muted">
        A unique view is one person or device per news per 24 hours; the uploader's own views do not count.
        A new rate applies to views that are not paid yet; money already in wallets does not change.
      </p>
      {error && <div className="admin-banner is-error">{error}</div>}
      {saved && <div className="admin-banner is-success">Earning settings saved.</div>}
      <button type="submit" className="admin-btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save settings'}</button>
    </form>
  )
}

export default Payments
