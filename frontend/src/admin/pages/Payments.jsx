import { useState } from 'react'
import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'

const EMPTY = { reporterId: '', amount: '', note: '', status: 'pending' }

function Payments() {
  const { newsroom, error, run } = useNewsroomAction()
  const [form, setForm] = useState(EMPTY)
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const { reporters, payments } = newsroom
  const reporterName = (id) => reporters.find((r) => r.id === id)?.name || id
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (await run(() => adminApi.addPayment(form))) setForm(EMPTY)
  }

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}

      <section className="admin-panel admin-lang-panel">
        <h2>Add Payment</h2>
        <form className="admin-form newsroom-form" onSubmit={handleSubmit}>
          <select required value={form.reporterId} onChange={set('reporterId')}>
            <option value="">Select reporter</option>
            {reporters.map((r) => (
              <option key={r.id} value={r.id}>{r.name} ({r.id})</option>
            ))}
          </select>
          <input required type="number" min="1" placeholder="Amount ₹" value={form.amount} onChange={set('amount')} />
          <input placeholder="Note" value={form.note} onChange={set('note')} />
          <select value={form.status} onChange={set('status')}>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
          <button type="submit" className="admin-btn-primary">Add Payment</button>
        </form>
      </section>

      <section className="admin-panel">
        <h2>Payment List ({payments.length})</h2>
        {payments.length === 0 ? (
          <p className="admin-muted">No payments yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reporter</th>
                  <th>Amount</th>
                  <th>Note</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                    <td>{reporterName(p.reporterId)}</td>
                    <td>₹{p.amount}</td>
                    <td>{p.note || '—'}</td>
                    <td><span className={`adm-pill is-${p.status}`}>{p.status}</span></td>
                    <td>
                      {p.status !== 'paid' && (
                        <button type="button" className="admin-btn-secondary" onClick={() => run(() => adminApi.markPaymentPaid(p.id))}>
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default Payments
