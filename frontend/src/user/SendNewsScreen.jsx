import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import KycStatusCard from '../shared/kyc/KycStatusCard'
import KycWizard from '../shared/kyc/KycWizard'
import SendNewsForm from '../shared/SendNewsForm'
import WalletView from '../shared/wallet/WalletView'
import PortalPage from './components/PortalPage'
import { savedZone } from './services/zoneApi'
import { userAuthApi, userSession } from './services/userAuth'

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN')

/**
 * /user/send-news: citizen news. The first time, the user fills a one-time KYC;
 * after that they go straight to the news form.
 */
function SendNewsScreen() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState('send')

  const load = useCallback(async () => {
    try {
      const [me, mine] = await Promise.all([userAuthApi.me(), userAuthApi.mySubmissions()])
      setUser(me.user)
      setSubmissions(mine.submissions || [])
      setError('')
    } catch (err) {
      if (err.status === 401) {
        userSession.clear()
        navigate('/user/login', { replace: true, state: { from: '/user/send-news' } })
      } else {
        setError(err.message)
      }
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  const needsKyc = user && ['not_submitted', 'rejected'].includes(user.kycStatus)

  return (
    <PortalPage title="Send News">
      {error && <p className="portal-msg is-error">{error}</p>}
      {!user && !error && <p>Loading...</p>}

      {user && needsKyc && (
        <>
          <KycStatusCard status={user.kycStatus} note={user.kycNote} />
          <div className="portal-card">
            <p>
              To send news we need your KYC <strong>one time</strong>: personal details, Aadhaar, PAN and bank
              account (for payments). Only the admin can see your documents.
            </p>
            <KycWizard
              initial={{ fullName: user.name, zoneId: user.zoneId || savedZone.get()?.id || '' }}
              onSubmit={async (formData) => {
                await userAuthApi.submitKyc(formData)
                await load()
              }}
            />
          </div>
        </>
      )}

      {user && !needsKyc && (
        <>
          <KycStatusCard status={user.kycStatus} summary={user.kycSummary} />
          <div className="sn-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'send'} className={tab === 'send' ? 'is-active' : ''} onClick={() => setTab('send')}>
              Send News
            </button>
            <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'is-active' : ''} onClick={() => setTab('mine')}>
              My News <span className="sn-count">{submissions.length}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'wallet'} className={tab === 'wallet' ? 'is-active' : ''} onClick={() => setTab('wallet')}>
              Wallet
            </button>
          </div>

          {tab === 'send' && (
            <SendNewsForm
              reporter={{ state: '', district: '' }}
              onSubmit={userAuthApi.submitNews}
              onUpload={userAuthApi.uploadMedia}
              onSent={load}
            />
          )}

          {tab === 'mine' &&
            (submissions.length === 0 ? (
              <div className="sn-empty">
                <i className="fi fi-rr-document" style={{ fontSize: 24, color: '#64748b' }} aria-hidden="true" />
                <strong>No news sent yet</strong>
                <p>News you send will show up here with its review status.</p>
                <button type="button" className="portal-btn" onClick={() => setTab('send')}>Send your first news</button>
              </div>
            ) : (
              submissions.map((item) => (
                <div key={item.id} className="sn-item">
                  <div className="sn-item-top">
                    <span className={`sn-pill is-${item.status}`}>{item.status}</span>
                    <time>{formatDate(item.createdAt)}</time>
                  </div>
                  <h2>{item.title}</h2>
                  {item.adminNote && <p className="sn-item-note">💬 Admin: {item.adminNote}</p>}
                </div>
              ))
            ))}

          {tab === 'wallet' && (
            <WalletView
              api={userAuthApi}
              kycPath="/user/send-news"
              onAuthError={() => {
                userSession.clear()
                navigate('/user/login', { replace: true, state: { from: '/user/send-news' } })
              }}
            />
          )}
        </>
      )}
    </PortalPage>
  )
}

export default SendNewsScreen
