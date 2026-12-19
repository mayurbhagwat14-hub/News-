import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './wallet.css'

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const when = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const STATUS_LABEL = { pending: 'Waiting for admin', paid: 'Paid', rejected: 'Rejected' }

/**
 * Wallet for a user or a reporter: balance, how earning works, withdrawal request and history.
 * `api` = { getWallet(), withdraw(amount) }; `kycPath` = where to complete KYC.
 */
function WalletView({ api, kycPath, onAuthError }) {
  const [wallet, setWallet] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('earnings')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  const load = useCallback(
    () =>
      api
        .getWallet()
        .then((res) => {
          setWallet(res)
          setError('')
        })
        .catch((err) => {
          if (err.status === 401) onAuthError?.()
          else setError(err.message)
        }),
    [api, onAuthError],
  )

  useEffect(() => {
    load()
  }, [load])

  if (error) return <p className="portal-msg is-error">{error}</p>
  if (!wallet) return <div className="wl-skel" aria-busy="true" />

  const { balance, earned, withdrawn, pending, rate, canWithdraw, txns, withdrawals } = wallet
  const hasPending = withdrawals.some((w) => w.status === 'pending')
  const belowMin = balance < rate.minWithdrawal

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      await api.withdraw(Number(amount))
      setAmount('')
      setNotice({ text: 'Request sent. Admin will check it and send the money to your bank account.' })
      setTab('withdrawals')
      await load()
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  let blocker = null
  if (!canWithdraw) {
    blocker = (
      <>
        Your KYC (with bank account) must be verified before you can withdraw.{' '}
        {kycPath && <Link to={kycPath}>Check KYC</Link>}
      </>
    )
  } else if (hasPending) {
    blocker = 'You have a request waiting for admin. You can ask again after it is closed.'
  } else if (belowMin) {
    blocker = `You can withdraw once your balance reaches ${rupees(rate.minWithdrawal)}.`
  }

  return (
    <div className="wl">
      <section className="wl-card">
        <span className="wl-card-label">Wallet balance</span>
        <strong className="wl-card-balance">{rupees(balance)}</strong>
        <div className="wl-card-row">
          <div><span>Total earned</span><strong>{rupees(earned)}</strong></div>
          <div><span>Withdrawn</span><strong>{rupees(withdrawn)}</strong></div>
          <div><span>Requested</span><strong>{rupees(pending)}</strong></div>
        </div>
      </section>

      <p className="wl-rate">
        {rate.enabled ? (
          <>💡 You earn <strong>{rupees(rate.amount)}</strong> for every <strong>{Number(rate.views).toLocaleString('en-IN')}</strong> unique views on your published news.</>
        ) : (
          <>Earning from views is paused right now.</>
        )}
      </p>

      {notice && <p className={`portal-msg ${notice.error ? 'is-error' : ''}`}>{notice.text}</p>}

      <form className="portal-card wl-withdraw" onSubmit={submit}>
        <h2>Withdraw money</h2>
        {blocker ? (
          <p className="wl-blocker">{blocker}</p>
        ) : (
          <>
            <label className="portal-field">
              <span>Amount (minimum {rupees(rate.minWithdrawal)}, up to {rupees(balance)})</span>
              <input
                required
                type="number"
                inputMode="decimal"
                min={rate.minWithdrawal}
                max={balance}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="₹"
              />
            </label>
            <button type="button" className="wl-all" onClick={() => setAmount(String(balance))}>Withdraw full balance</button>
            <button type="submit" className="portal-btn" disabled={busy}>{busy ? 'Sending...' : 'Request withdrawal'}</button>
            <small className="wl-hint">Money is sent to the bank account in your KYC.</small>
          </>
        )}
      </form>

      <div className="portal-tabs">
        <button type="button" className={tab === 'earnings' ? 'is-active' : ''} onClick={() => setTab('earnings')}>
          Earnings ({txns.length})
        </button>
        <button type="button" className={tab === 'withdrawals' ? 'is-active' : ''} onClick={() => setTab('withdrawals')}>
          Withdrawals ({withdrawals.length})
        </button>
      </div>

      {tab === 'earnings' &&
        (txns.length === 0 ? (
          <p className="wl-empty">No earnings yet. Your approved news earns money as people read it.</p>
        ) : (
          <div className="wl-list">
            {txns.map((t) => (
              <div key={t.id} className="wl-row">
                <div>
                  <strong>{t.type === 'earning' ? 'Earned from views' : 'From admin'}</strong>
                  <small>{when(t.createdAt)}{t.note && ` • ${t.note}`}</small>
                </div>
                <b className={t.amount < 0 ? 'is-debit' : 'is-credit'}>
                  {t.amount < 0 ? '−' : '+'}{rupees(Math.abs(t.amount))}
                </b>
              </div>
            ))}
          </div>
        ))}

      {tab === 'withdrawals' &&
        (withdrawals.length === 0 ? (
          <p className="wl-empty">No withdrawal requests yet.</p>
        ) : (
          <div className="wl-list">
            {withdrawals.map((w) => (
              <div key={w.id} className="wl-row">
                <div>
                  <strong>{rupees(w.amount)}</strong>
                  <small>
                    {when(w.createdAt)}
                    {w.bank && ` • ${w.bank.bankName} ${w.bank.accountNumber}`}
                  </small>
                  {w.status === 'paid' && w.utr && <small>UTR: {w.utr}</small>}
                  {w.adminNote && <small>Admin: {w.adminNote}</small>}
                </div>
                <span className={`sn-pill is-${w.status}`}>{STATUS_LABEL[w.status] || w.status}</span>
              </div>
            ))}
          </div>
        ))}
    </div>
  )
}

export default WalletView
