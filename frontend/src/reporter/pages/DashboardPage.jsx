import { Link } from 'react-router-dom'
import { EmptyState, NewsItem, ReporterHero, formatDate } from './shared'

const greet = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function DashboardPage({ data }) {
  const { reporter, totals, news, payments } = data
  const kycVerified = reporter.kycStatus === 'verified'
  const canUpload = reporter.status === 'approved'

  return (
    <>
      <ReporterHero reporter={reporter} greeting={greet()} />

      {!kycVerified && (
        <Link to="/reporter/profile" className="rp-alert">
          <span aria-hidden="true">{reporter.kycStatus === 'pending' ? '⏳' : '⚠️'}</span>
          <div>
            <strong>{reporter.kycStatus === 'pending' ? 'KYC under review' : 'Complete your KYC'}</strong>
            <small>
              {reporter.kycStatus === 'pending' ? 'Admin is checking your documents' : 'Needed before you can upload news'}
            </small>
          </div>
          <i aria-hidden="true">›</i>
        </Link>
      )}

      <div className="rp-earnings">
        <div>
          <span>Total paid</span>
          <strong>₹{totals.paid}</strong>
        </div>
        <div className="is-due">
          <span>Pending</span>
          <strong>₹{totals.due}</strong>
        </div>
      </div>

      <div className="rp-stats">
        <div className="rp-stat"><i aria-hidden="true">📰</i><strong>{totals.news}</strong><span>News sent</span></div>
        <div className="rp-stat"><i aria-hidden="true">👁</i><strong>{totals.views}</strong><span>Views</span></div>
        <div className="rp-stat"><i aria-hidden="true">♥</i><strong>{totals.likes}</strong><span>Likes</span></div>
      </div>

      {canUpload && (
        <Link to="/reporter/upload" className="rp-cta">
          <span aria-hidden="true">＋</span>
          <div>
            <strong>Upload news</strong>
            <small>Article, video or photo story</small>
          </div>
          <i aria-hidden="true">›</i>
        </Link>
      )}

      <div className="rp-section-head">
        <h3>Recent news</h3>
        {news.length > 0 && <Link to="/reporter/news">See all</Link>}
      </div>
      {news.length === 0 ? (
        <EmptyState icon="📰" title="No news yet" text="Stories you upload will show up here." />
      ) : (
        news.slice(0, 3).map((item) => <NewsItem key={item.id} item={item} />)
      )}

      <div className="rp-section-head">
        <h3>Payments</h3>
      </div>
      {payments.length === 0 ? (
        <EmptyState icon="💸" title="No payments yet" text="Payments for your approved news will appear here." />
      ) : (
        <div className="rp-list">
          {payments.map((p) => (
            <div key={p.id} className="rp-row">
              <div>
                <strong>₹{p.amount}</strong>
                <small>{formatDate(p.createdAt)}{p.note && ` • ${p.note}`}</small>
              </div>
              <span className={`sn-pill is-${p.status}`}>{p.status}</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default DashboardPage
